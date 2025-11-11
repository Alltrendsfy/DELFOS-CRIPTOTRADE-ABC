
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { placeOCOOrder } from '@/lib/kraken/trading';
import { randomUUID } from 'crypto';

/**
 * POST /api/execution/place-oco
 * Place OCO (One-Cancels-Other) order: entry + stop-loss + take-profit
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { pair, side, volume, entryPrice, stopLoss, takeProfit, validate = false } = body;

    // Validate required fields
    if (!pair || !side || !volume || !entryPrice || !stopLoss || !takeProfit) {
      return NextResponse.json({
        error: 'Missing required fields',
        required: ['pair', 'side', 'volume', 'entryPrice', 'stopLoss', 'takeProfit'],
      }, { status: 400 });
    }

    // Generate OCO group ID
    const ocoGroupId = randomUUID();

    // Get risk config for user
    const riskConfig = await prisma.riskConfig.findUnique({
      where: { userId: session.user.id },
    });

    // Calculate position size based on risk
    const accountBalance = await getAccountBalance(session.user.id);
    const riskPerTrade = riskConfig?.riskPerTrade || 0.02;
    const riskAmount = accountBalance * riskPerTrade;

    try {
      // Place OCO order on Kraken
      const krakenResponse = await placeOCOOrder({
        pair,
        side,
        volume,
        entryPrice,
        stopLoss,
        takeProfit,
        validate,
      });

      // Create order records in database
      const orders = [];

      // Entry order
      if (krakenResponse.entryOrder) {
        const entryOrder = await prisma.order.create({
          data: {
            userId: session.user.id,
            symbol: pair,
            type: 'limit',
            side,
            quantity: parseFloat(volume),
            price: parseFloat(entryPrice),
            status: validate ? 'pending' : 'open',
            krakenId: krakenResponse.entryOrder.result?.txid?.[0] || null,
            isOCO: true,
            ocoGroupId,
          },
        });
        orders.push(entryOrder);
      }

      // Stop-loss order
      if (krakenResponse.stopLossOrder) {
        const stopLossOrder = await prisma.order.create({
          data: {
            userId: session.user.id,
            symbol: pair,
            type: 'stop-loss',
            side: side === 'buy' ? 'sell' : 'buy',
            quantity: parseFloat(volume),
            stopPrice: parseFloat(stopLoss),
            status: validate ? 'pending' : 'open',
            krakenId: krakenResponse.stopLossOrder.result?.txid?.[0] || null,
            isOCO: true,
            ocoGroupId,
          },
        });
        orders.push(stopLossOrder);
      }

      // Take-profit order
      if (krakenResponse.takeProfitOrder) {
        const takeProfitOrder = await prisma.order.create({
          data: {
            userId: session.user.id,
            symbol: pair,
            type: 'take-profit',
            side: side === 'buy' ? 'sell' : 'buy',
            quantity: parseFloat(volume),
            stopPrice: parseFloat(takeProfit),
            status: validate ? 'pending' : 'open',
            krakenId: krakenResponse.takeProfitOrder.result?.txid?.[0] || null,
            isOCO: true,
            ocoGroupId,
          },
        });
        orders.push(takeProfitOrder);
      }

      // Create position record if not validation mode
      if (!validate) {
        await prisma.position.create({
          data: {
            userId: session.user.id,
            symbol: pair,
            side,
            entryPrice: parseFloat(entryPrice),
            quantity: parseFloat(volume),
            stopLoss: parseFloat(stopLoss),
            takeProfit: parseFloat(takeProfit),
            status: 'open',
          },
        });
      }

      return NextResponse.json({
        success: true,
        ocoGroupId,
        orders,
        krakenResponse,
        message: validate ? 'OCO order validated successfully' : 'OCO order placed successfully',
      });

    } catch (krakenError: any) {
      console.error('❌ Kraken error:', krakenError);
      return NextResponse.json({
        error: 'Failed to place OCO order on Kraken',
        details: krakenError.message,
      }, { status: 500 });
    }

  } catch (error: any) {
    console.error('❌ Error in place-oco API:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error.message,
    }, { status: 500 });
  }
}

/**
 * Helper: Get account balance in USD
 */
async function getAccountBalance(userId: string): Promise<number> {
  try {
    const balance = await prisma.accountBalance.findFirst({
      where: {
        userId,
        asset: 'USD',
      },
    });

    return balance ? parseFloat(balance.balance) : 0;
  } catch (error) {
    console.error('Error fetching account balance:', error);
    return 0;
  }
}
