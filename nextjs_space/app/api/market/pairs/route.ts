
import { NextResponse } from 'next/server';
import { krakenClient } from '@/lib/kraken';
import { prisma } from '@/lib/db';
import { parsePairName } from '@/lib/kraken/utils';

/**
 * GET /api/market/pairs
 * Get all trading pairs
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active') === 'true';
    const quote = searchParams.get('quote'); // Filter by quote currency (USD, EUR, etc.)

    const where: any = {};
    
    if (activeOnly) {
      where.active = true;
    }
    
    if (quote) {
      where.quoteAsset = quote.toUpperCase();
    }

    const pairs = await prisma.tradingPair.findMany({
      where,
      orderBy: { symbol: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: pairs,
      count: pairs.length,
    });
  } catch (error) {
    console.error('Error fetching trading pairs:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch trading pairs',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/market/pairs/sync
 * Sync trading pairs from Kraken API
 */
export async function POST() {
  try {
    // Fetch tradable pairs from Kraken
    const pairsInfo = await krakenClient.getTradablePairs();

    const pairsToSync = [];

    for (const [krakenPairId, info] of Object.entries(pairsInfo)) {
      // Skip if status is not "online"
      if (info.status !== 'online') {
        continue;
      }

      const parsed = parsePairName(krakenPairId);
      const symbol = `${parsed.base}${parsed.quote}`;

      pairsToSync.push({
        symbol,
        krakenPairId,
        baseAsset: parsed.base,
        quoteAsset: parsed.quote,
        minOrderSize: info.ordermin,
        minOrderCost: info.costmin || '0',
        pricePrecision: info.pair_decimals,
        lotDecimals: info.lot_decimals,
        costDecimals: info.cost_decimals,
        active: info.status === 'online',
      });
    }

    // Upsert pairs
    const operations = pairsToSync.map((pair) =>
      prisma.tradingPair.upsert({
        where: { krakenPairId: pair.krakenPairId },
        update: {
          minOrderSize: pair.minOrderSize,
          minOrderCost: pair.minOrderCost,
          active: pair.active,
        },
        create: pair,
      })
    );

    await Promise.all(operations);

    return NextResponse.json({
      success: true,
      message: `Synced ${pairsToSync.length} trading pairs from Kraken`,
      count: pairsToSync.length,
    });
  } catch (error) {
    console.error('Error syncing trading pairs:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to sync trading pairs',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
