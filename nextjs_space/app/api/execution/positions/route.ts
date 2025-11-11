
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

/**
 * GET /api/execution/positions
 * Get all positions for authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'open';

    const positions = await prisma.position.findMany({
      where: {
        userId: session.user.id,
        ...(status && status !== 'all' ? { status } : {}),
      },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
        },
        trades: {
          orderBy: { executedAt: 'desc' },
        },
      },
      orderBy: {
        openedAt: 'desc',
      },
    });

    // Calculate current P&L for each position
    const positionsWithPnL = await Promise.all(
      positions.map(async (position: any) => {
        // Get current price from latest ticker
        const ticker = await prisma.tickerData.findFirst({
          where: {
            pair: {
              symbol: position.symbol.replace('/', ''),
            },
          },
          orderBy: { timestamp: 'desc' },
        });

        const currentPrice = ticker ? parseFloat(ticker.lastPrice) : position.currentPrice || position.entryPrice;
        
        // Calculate unrealized P&L
        const priceDiff = position.side === 'buy' 
          ? currentPrice - position.entryPrice
          : position.entryPrice - currentPrice;
        
        const unrealizedPnL = priceDiff * position.quantity;
        const unrealizedPnLPercent = (priceDiff / position.entryPrice) * 100;

        return {
          ...position,
          currentPrice,
          unrealizedPnL,
          unrealizedPnLPercent,
        };
      })
    );

    return NextResponse.json({
      success: true,
      positions: positionsWithPnL,
    });

  } catch (error: any) {
    console.error('❌ Error fetching positions:', error);
    return NextResponse.json({
      error: 'Failed to fetch positions',
      details: error.message,
    }, { status: 500 });
  }
}

/**
 * PATCH /api/execution/positions
 * Update a position (close, update stop-loss/take-profit)
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { positionId, action, stopLoss, takeProfit } = body;

    if (!positionId) {
      return NextResponse.json({ error: 'Position ID required' }, { status: 400 });
    }

    const position = await prisma.position.findUnique({
      where: { id: positionId },
    });

    if (!position || position.userId !== session.user.id) {
      return NextResponse.json({ error: 'Position not found' }, { status: 404 });
    }

    if (action === 'close') {
      // Close position
      const updatedPosition = await prisma.position.update({
        where: { id: positionId },
        data: {
          status: 'closed',
          closedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        position: updatedPosition,
        message: 'Position closed successfully',
      });
    }

    if (action === 'update') {
      // Update stop-loss/take-profit
      const updatedPosition = await prisma.position.update({
        where: { id: positionId },
        data: {
          ...(stopLoss && { stopLoss: parseFloat(stopLoss) }),
          ...(takeProfit && { takeProfit: parseFloat(takeProfit) }),
        },
      });

      return NextResponse.json({
        success: true,
        position: updatedPosition,
        message: 'Position updated successfully',
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  } catch (error: any) {
    console.error('❌ Error updating position:', error);
    return NextResponse.json({
      error: 'Failed to update position',
      details: error.message,
    }, { status: 500 });
  }
}
