
import { NextResponse } from 'next/server';

/**
 * POST /api/market/sync
 * Sync all market data (assets, pairs, ticker)
 */
export async function POST() {
  try {
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const results: any = {};

    // 1. Sync assets
    console.log('Syncing assets...');
    const assetsResponse = await fetch(`${baseUrl}/api/market/assets`, {
      method: 'POST',
    });
    results.assets = await assetsResponse.json();

    // 2. Sync pairs
    console.log('Syncing pairs...');
    const pairsResponse = await fetch(`${baseUrl}/api/market/pairs`, {
      method: 'POST',
    });
    results.pairs = await pairsResponse.json();

    // 3. Update ticker for top pairs
    console.log('Updating ticker data...');
    const tickerResponse = await fetch(`${baseUrl}/api/market/ticker?limit=100`);
    results.ticker = await tickerResponse.json();

    // 4. Calculate top 100
    console.log('Calculating top 100...');
    const top100Response = await fetch(`${baseUrl}/api/market/top100?limit=100`);
    results.top100 = await top100Response.json();

    return NextResponse.json({
      success: true,
      message: 'Market data synced successfully',
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error syncing market data:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to sync market data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/market/sync
 * Get sync status
 */
export async function GET() {
  try {
    const { prisma } = await import('@/lib/db');

    const assetsCount = await prisma.cryptoAsset.count();
    const pairsCount = await prisma.tradingPair.count();
    const tickersCount = await prisma.tickerData.count();

    const lastTicker = await prisma.tickerData.findFirst({
      orderBy: { timestamp: 'desc' },
      select: { timestamp: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        assetsCount,
        pairsCount,
        tickersCount,
        lastUpdate: lastTicker?.timestamp || null,
      },
    });
  } catch (error) {
    console.error('Error getting sync status:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to get sync status',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
