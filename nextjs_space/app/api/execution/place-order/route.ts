
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { placeOrder, validateOrderParams } from '@/lib/kraken/trading';

/**
 * POST /api/execution/place-order
 * Place a single order on Kraken
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { pair, side, orderType, volume, price, price2, validate = false } = body;

    // Validate params
    const validation = validateOrderParams({
      pair,
      side,
      orderType,
      volume,
      price,
      price2,
    });

    if (!validation.valid) {
      return NextResponse.json({
        error: 'Invalid order parameters',
        details: validation.errors,
      }, { status: 400 });
    }

    // Get user's risk config
    const riskConfig = await prisma.riskConfig.findUnique({
      where: { userId: session.user.id },
    });

    // Create order record in database (pending)
    const orderRecord = await prisma.order.create({
      data: {
        userId: session.user.id,
        symbol: pair,
        type: orderType,
        side,
        quantity: parseFloat(volume),
        price: price ? parseFloat(price) : null,
        stopPrice: price2 ? parseFloat(price2) : null,
        status: 'pending',
      },
    });

    try {
      // Place order on Kraken
      const krakenResponse = await placeOrder({
        pair,
        side,
        orderType,
        volume,
        price,
        price2,
        validate,
      });

      // Update order record with Kraken response
      const updatedOrder = await prisma.order.update({
        where: { id: orderRecord.id },
        data: {
          status: validate ? 'pending' : 'open',
          krakenId: krakenResponse.result?.txid?.[0] || null,
        },
      });

      // If not validation mode, create position record
      if (!validate && orderType === 'market') {
        await prisma.position.create({
          data: {
            userId: session.user.id,
            symbol: pair,
            side,
            entryPrice: price ? parseFloat(price) : 0,
            quantity: parseFloat(volume),
            stopLoss: riskConfig?.stopLossPercent 
              ? parseFloat(price || '0') * (1 - riskConfig.stopLossPercent / 100)
              : null,
            takeProfit: riskConfig?.takeProfitPercent
              ? parseFloat(price || '0') * (1 + riskConfig.takeProfitPercent / 100)
              : null,
            status: 'open',
          },
        });
      }

      return NextResponse.json({
        success: true,
        order: updatedOrder,
        krakenResponse,
        message: validate ? 'Order validated successfully' : 'Order placed successfully',
      });

    } catch (krakenError: any) {
      // Update order record with error
      await prisma.order.update({
        where: { id: orderRecord.id },
        data: {
          status: 'failed',
          errorMsg: krakenError.message,
        },
      });

      return NextResponse.json({
        error: 'Failed to place order on Kraken',
        details: krakenError.message,
      }, { status: 500 });
    }

  } catch (error: any) {
    console.error('❌ Error in place-order API:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error.message,
    }, { status: 500 });
  }
}
