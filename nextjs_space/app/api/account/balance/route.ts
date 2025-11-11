
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { krakenClient } from '@/lib/kraken';
import { prisma } from '@/lib/db';
import { fromKrakenSymbol } from '@/lib/kraken/utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/account/balance
 * Get user's account balance from Kraken
 * Requires authentication
 */
export async function GET() {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    // Try to fetch balance from Kraken
    let balanceData;
    try {
      balanceData = await krakenClient.getAccountBalance();
    } catch (credError: any) {
      // If credentials are not configured, return a user-friendly error
      if (credError.message && credError.message.includes('credentials')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Kraken API credentials not configured',
            message: 'Please configure your Kraken API credentials to view your balance',
          },
          { status: 200 } // Return 200 so client doesn't show console error
        );
      }
      throw credError; // Re-throw other errors
    }

    // Process and store balance
    const balances = [];
    let totalUSD = 0;

    for (const [asset, balance] of Object.entries(balanceData)) {
      const normalizedAsset = fromKrakenSymbol(asset);
      const balanceFloat = parseFloat(balance);

      if (balanceFloat > 0) {
        balances.push({
          asset: normalizedAsset,
          balance: balance,
          available: balance, // Simplified - Kraken returns total balance
        });

        // Store in database
        await prisma.accountBalance.upsert({
          where: {
            userId_asset: {
              userId: user.id,
              asset: normalizedAsset,
            },
          },
          update: {
            balance,
            available: balance,
            timestamp: new Date(),
          },
          create: {
            userId: user.id,
            asset: normalizedAsset,
            balance,
            available: balance,
            timestamp: new Date(),
          },
        });

        // Calculate total in USD (simplified - would need price conversion)
        if (normalizedAsset === 'USD') {
          totalUSD += balanceFloat;
        }
      }
    }

    // Get trade balance for more detailed info
    const tradeBalance = await krakenClient.getTradeBalance('ZUSD');

    return NextResponse.json({
      success: true,
      data: {
        balances,
        totalUSD: parseFloat(tradeBalance.eb),
        equity: parseFloat(tradeBalance.e),
        tradeBalance: parseFloat(tradeBalance.tb),
        freeMargin: parseFloat(tradeBalance.mf),
        unrealizedPnL: parseFloat(tradeBalance.n),
      },
    });
  } catch (error) {
    console.error('Error fetching account balance:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch account balance',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
