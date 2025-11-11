
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * GET /api/market/top100
 * Get top 100 cryptocurrencies by volume and liquidity
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100;
    const quoteAsset = searchParams.get('quote') || 'USD';

    // Get active pairs with the specified quote asset
    const pairs = await prisma.tradingPair.findMany({
      where: {
        active: true,
        quoteAsset: quoteAsset.toUpperCase(),
      },
      include: {
        tickers: {
          take: 1,
          orderBy: { timestamp: 'desc' },
        },
      },
    });

    // Calculate scores based on volume and spread (liquidity indicator)
    const scored = pairs
      .filter((pair: any) => pair.tickers.length > 0)
      .map((pair: any) => {
        const ticker = pair.tickers[0];
        const volume = parseFloat(ticker.volume24h);
        const spread = ticker.spread || 1; // Default 1% if no spread

        // Score: higher volume + lower spread = better
        // Normalize spread (lower is better, so we inverse it)
        const spreadScore = 1 / (spread + 0.1); // Add 0.1 to avoid division by zero
        const score = volume * spreadScore;

        return {
          symbol: pair.symbol,
          baseAsset: pair.baseAsset,
          quoteAsset: pair.quoteAsset,
          lastPrice: ticker.lastPrice,
          volume24h: ticker.volume24h,
          change24h: ticker.change24h,
          spread: ticker.spread,
          score,
          krakenPairId: pair.krakenPairId,
        };
      })
      .sort((a: any, b: any) => b.score - a.score)
      .slice(0, limit);

    // Assign ranks
    const ranked = scored.map((item: any, index: number) => ({
      ...item,
      rank: index + 1,
    }));

    // Update ranks in database
    for (const item of ranked) {
      const asset = await prisma.cryptoAsset.findUnique({
        where: { symbol: item.baseAsset },
      });

      if (asset) {
        await prisma.cryptoAsset.update({
          where: { id: asset.id },
          data: { rank: item.rank },
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: ranked,
      count: ranked.length,
      criteria: {
        quoteAsset,
        sortBy: 'volume * liquidity',
        description: 'Ranked by 24h volume weighted by liquidity (inverse of spread)',
      },
    });
  } catch (error) {
    console.error('Error calculating top 100:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to calculate top 100',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
