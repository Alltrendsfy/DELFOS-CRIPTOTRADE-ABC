
import { NextResponse } from 'next/server';
import { krakenClient } from '@/lib/kraken';
import { prisma } from '@/lib/db';
import { calculatePercentageChange } from '@/lib/kraken/utils';

export const dynamic = 'force-dynamic';

/**
 * GET /api/market/ticker
 * Get ticker data (current prices)
 * Query params: ?pairs=BTCUSD,ETHUSD or ?all=true
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const pairsParam = searchParams.get('pairs');
    const all = searchParams.get('all') === 'true';
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;

    let pairs: string[];

    if (all) {
      // Get all active pairs from database
      const activePairs = await prisma.tradingPair.findMany({
        where: { active: true },
        select: { krakenPairId: true },
        take: limit,
      });
      pairs = activePairs.map((p: any) => p.krakenPairId);
    } else if (pairsParam) {
      // Get specific pairs
      const symbols = pairsParam.split(',').map((s) => s.trim());
      const dbPairs = await prisma.tradingPair.findMany({
        where: {
          symbol: { in: symbols },
        },
        select: { krakenPairId: true },
      });
      pairs = dbPairs.map((p: any) => p.krakenPairId);
    } else {
      // Default: get top pairs by volume (USD and EUR pairs)
      const defaultPairs = await prisma.tradingPair.findMany({
        where: {
          active: true,
          OR: [
            { quoteAsset: 'USD' },
            { quoteAsset: 'EUR' },
          ],
        },
        select: { krakenPairId: true },
        take: limit || 50,
      });
      pairs = defaultPairs.map((p: any) => p.krakenPairId);
    }

    if (pairs.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
        message: 'No pairs found',
      });
    }

    // Fetch ticker data from Kraken
    const tickerData = await krakenClient.getTickerInfo(pairs);

    // Process and store ticker data
    const tickerResults = [];

    for (const [krakenPairId, data] of Object.entries(tickerData)) {
      // Find pair in database
      const pair = await prisma.tradingPair.findUnique({
        where: { krakenPairId },
      });

      if (!pair) continue;

      const lastPrice = parseFloat(data.c[0]);
      const open24h = parseFloat(data.o);
      const change24h = calculatePercentageChange(lastPrice, open24h);

      const askPrice = data.a[0];
      const bidPrice = data.b[0];
      const spread = ((parseFloat(askPrice) - parseFloat(bidPrice)) / parseFloat(bidPrice)) * 100;

      // Upsert ticker data
      const ticker = await prisma.tickerData.upsert({
        where: { pairId: pair.id },
        update: {
          askPrice: data.a[0],
          bidPrice: data.b[0],
          lastPrice: data.c[0],
          volume24h: data.v[1],
          vwap24h: data.p[1],
          low24h: data.l[1],
          high24h: data.h[1],
          open24h: data.o,
          change24h,
          spread,
          tradesCount: data.t[1],
          timestamp: new Date(),
        },
        create: {
          pairId: pair.id,
          askPrice: data.a[0],
          bidPrice: data.b[0],
          lastPrice: data.c[0],
          volume24h: data.v[1],
          vwap24h: data.p[1],
          low24h: data.l[1],
          high24h: data.h[1],
          open24h: data.o,
          change24h,
          spread,
          tradesCount: data.t[1],
          timestamp: new Date(),
        },
      });

      tickerResults.push({
        pair: pair.symbol,
        baseAsset: pair.baseAsset,
        quoteAsset: pair.quoteAsset,
        ...ticker,
      });
    }

    return NextResponse.json({
      success: true,
      data: tickerResults,
      count: tickerResults.length,
    });
  } catch (error) {
    console.error('Error fetching ticker data:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch ticker data',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
