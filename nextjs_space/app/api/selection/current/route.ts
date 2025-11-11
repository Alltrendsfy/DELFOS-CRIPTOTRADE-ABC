
/**
 * API: Get Current Selection
 * GET /api/selection/current
 * 
 * Retorna a seleção ativa atual de ativos
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';

// Mark as dynamic route to use headers
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    // Buscar seleção ativa mais recente
    const activeSelection = await prisma.assetSelection.findFirst({
      where: { status: 'ACTIVE' },
      orderBy: { timestamp: 'desc' },
      include: {
        clusterMembers: {
          orderBy: [{ clusterId: 'asc' }, { rank: 'asc' }],
        },
      },
    });

    if (!activeSelection) {
      return NextResponse.json(
        { error: 'Nenhuma seleção ativa encontrada' },
        { status: 404 }
      );
    }

    // Agrupar por cluster
    const clusterMap = new Map<number, any[]>();
    
    activeSelection.clusterMembers.forEach((member: any) => {
      if (!clusterMap.has(member.clusterId)) {
        clusterMap.set(member.clusterId, []);
      }
      
      clusterMap.get(member.clusterId)!.push({
        symbol: member.symbol,
        pairSymbol: member.pairSymbol,
        score: parseFloat(member.score.toString()),
        rank: member.rank,
        volume24h: parseFloat(member.volume24h.toString()),
        volatility: member.volatility ? parseFloat(member.volatility.toString()) : null,
        momentum24h: member.momentum24h ? parseFloat(member.momentum24h.toString()) : null,
      });
    });

    const clusters = Array.from(clusterMap.entries()).map(([clusterId, members]) => ({
      clusterId,
      assetCount: members.length,
      assets: members,
      avgScore: (members.reduce((sum, m) => sum + m.score, 0) / members.length).toFixed(4),
    }));

    return NextResponse.json({
      success: true,
      selection: {
        runId: activeSelection.runId,
        timestamp: activeSelection.timestamp,
        totalAssets: activeSelection.totalAssets,
        clustersCount: activeSelection.clustersCount,
        assetsPerCluster: activeSelection.assetsPerCluster,
        avgScore: parseFloat(activeSelection.avgScore?.toString() || '0'),
        selectedAssets: activeSelection.selectedAssets,
      },
      clusters,
    });

  } catch (error: any) {
    console.error('[Get Current Selection] Erro:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar seleção atual', details: error.message },
      { status: 500 }
    );
  }
}
