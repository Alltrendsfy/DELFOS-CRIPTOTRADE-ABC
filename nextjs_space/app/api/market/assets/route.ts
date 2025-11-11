
import { NextResponse } from 'next/server';
import { krakenClient } from '@/lib/kraken';
import { prisma } from '@/lib/db';
import { fromKrakenSymbol } from '@/lib/kraken/utils';

/**
 * GET /api/market/assets
 * Get all crypto assets
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tradableOnly = searchParams.get('tradable') === 'true';

    // Get from database
    const assets = await prisma.cryptoAsset.findMany({
      where: tradableOnly ? { tradable: true } : undefined,
      orderBy: [
        { rank: 'asc' },
        { symbol: 'asc' },
      ],
    });

    return NextResponse.json({
      success: true,
      data: assets,
      count: assets.length,
    });
  } catch (error) {
    console.error('Error fetching assets:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch assets',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/market/assets/sync
 * Sync assets from Kraken API
 */
export async function POST() {
  try {
    // Fetch asset info from Kraken
    const assetsInfo = await krakenClient.getAssetInfo();

    const assetsToSync = [];

    for (const [krakenId, info] of Object.entries(assetsInfo)) {
      const symbol = fromKrakenSymbol(info.altname);

      assetsToSync.push({
        symbol,
        name: info.altname, // We'll enhance this later with proper names
        krakenId,
        decimals: info.decimals,
        displayDecimals: info.display_decimals,
        tradable: true,
      });
    }

    // Upsert assets
    const operations = assetsToSync.map((asset) =>
      prisma.cryptoAsset.upsert({
        where: { krakenId: asset.krakenId },
        update: {
          decimals: asset.decimals,
          displayDecimals: asset.displayDecimals,
          tradable: asset.tradable,
        },
        create: asset,
      })
    );

    await Promise.all(operations);

    return NextResponse.json({
      success: true,
      message: `Synced ${assetsToSync.length} assets from Kraken`,
      count: assetsToSync.length,
    });
  } catch (error) {
    console.error('Error syncing assets:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to sync assets',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
