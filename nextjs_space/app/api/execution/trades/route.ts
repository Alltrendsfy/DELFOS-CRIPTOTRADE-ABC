
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

/**
 * GET /api/execution/trades
 * Get trade history for authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol');
    const limit = parseInt(searchParams.get('limit') || '100');

    const trades = await prisma.trade.findMany({
      where: {
        userId: session.user.id,
        ...(symbol ? { symbol } : {}),
      },
      include: {
        position: true,
      },
      orderBy: {
        executedAt: 'desc',
      },
      take: limit,
    });

    // Calculate statistics
    const totalTrades = trades.length;
    const totalVolume = trades.reduce((sum: number, t: any) => sum + (t.quantity * t.price), 0);
    const totalFees = trades.reduce((sum: number, t: any) => sum + t.fee, 0);
    const realizedPnL = trades.reduce((sum: number, t: any) => sum + (t.realizedPnL || 0), 0);

    return NextResponse.json({
      success: true,
      trades,
      stats: {
        totalTrades,
        totalVolume,
        totalFees,
        realizedPnL,
      },
    });

  } catch (error: any) {
    console.error('❌ Error fetching trades:', error);
    return NextResponse.json({
      error: 'Failed to fetch trades',
      details: error.message,
    }, { status: 500 });
  }
}
