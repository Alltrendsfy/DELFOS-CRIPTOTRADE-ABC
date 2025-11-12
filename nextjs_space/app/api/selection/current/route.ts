
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

/**
 * GET /api/selection/current
 * Get the current/latest active asset selection
 */
export async function GET(request: NextRequest) {
  try {
    // Find the most recent active selection
    const selection = await prisma.assetSelection.findFirst({
      where: {
        status: 'ACTIVE',
      },
      include: {
        clusterMembers: {
          orderBy: [
            { clusterId: 'asc' },
            { rank: 'asc' },
          ],
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
    });

    if (!selection) {
      return NextResponse.json({
        success: true,
        selection: null,
        message: 'No active selection found',
      });
    }

    // Group by clusters
    const clusterMap = new Map<number, any[]>();
    selection.clusterMembers.forEach((member: any) => {
      if (!clusterMap.has(member.clusterId)) {
        clusterMap.set(member.clusterId, []);
      }
      clusterMap.get(member.clusterId)?.push(member);
    });

    const clusters = Array.from(clusterMap.entries()).map(([id, members]) => ({
      clusterId: id,
      assetCount: members.length,
      assets: members.map((m: any) => ({
        symbol: m.symbol,
        pairSymbol: m.pairSymbol,
        score: typeof m.score === 'number' ? m.score : parseFloat(m.score?.toString() || '0'),
        rank: m.rank,
        volume24h: typeof m.volume24h === 'number' ? m.volume24h : parseFloat(m.volume24h?.toString() || '0'),
        volatility: m.volatility !== null && typeof m.volatility === 'number' ? m.volatility : (m.volatility ? parseFloat(m.volatility.toString()) : null),
        momentum24h: m.momentum24h !== null && typeof m.momentum24h === 'number' ? m.momentum24h : (m.momentum24h ? parseFloat(m.momentum24h.toString()) : null),
      })),
      avgScore: members.length > 0
        ? (members.reduce((sum: number, m: any) => sum + (typeof m.score === 'number' ? m.score : parseFloat(m.score?.toString() || '0')), 0) / members.length).toFixed(4)
        : '0.0000',
    }));

    return NextResponse.json({
      success: true,
      selection: {
        runId: selection.runId,
        timestamp: selection.timestamp,
        totalAssets: selection.totalAssets,
        clustersCount: selection.clustersCount,
        assetsPerCluster: selection.assetsPerCluster,
        avgScore: typeof selection.avgScore === 'number' ? selection.avgScore : parseFloat(selection.avgScore?.toString() || '0'),
        selectedAssets: selection.selectedAssets,
      },
      clusters,
    });

  } catch (error: any) {
    console.error('❌ Error fetching current selection:', error);
    return NextResponse.json({
      error: 'Failed to fetch current selection',
      details: error.message,
    }, { status: 500 });
  }
}
