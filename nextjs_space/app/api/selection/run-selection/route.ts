
/**
 * API: Run Asset Selection
 * POST /api/selection/run-selection
 * 
 * Executa seleção completa: filtrar → ranquear → clusterizar → selecionar TOP 100
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AssetScorer } from '@/lib/selection/asset-scorer';

interface SelectionParams {
  targetAssets?: number;        // Padrão: 100
  clustersCount?: number;        // Padrão: 10
  campaignId?: string;           // Opcional: vincular a campanha
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const body = await request.json();
    const params: SelectionParams = {
      targetAssets: body.targetAssets || 100,
      clustersCount: body.clustersCount || 10,
      campaignId: body.campaignId,
    };

    const assetsPerCluster = Math.floor(params.targetAssets! / params.clustersCount!);

    console.log(`[Asset Selection] Iniciando seleção: ${params.targetAssets} ativos, ${params.clustersCount} clusters`);

    // ETAPA 1: Buscar scores mais recentes
    const latestScores = await prisma.assetScore.findMany({
      orderBy: { timestamp: 'desc' },
      take: 1,
    });

    if (latestScores.length === 0) {
      return NextResponse.json(
        { error: 'Nenhum score encontrado. Execute primeiro o cálculo de scores.' },
        { status: 400 }
      );
    }

    const latestRunId = latestScores[0].runId;

    const allScores = await prisma.assetScore.findMany({
      where: { runId: latestRunId },
      orderBy: { rank: 'asc' },
    });

    console.log(`[Asset Selection] Encontrados ${allScores.length} ativos com scores`);

    // ETAPA 2: Selecionar TOP N ativos
    const selectedScores = allScores.slice(0, params.targetAssets);

    // ETAPA 3: Clusterizar ativos
    const scoredAssets = selectedScores.map((s: any) => ({
      symbol: s.symbol,
      pairSymbol: s.pairSymbol,
      volumeScore: parseFloat(s.volumeScore.toString()),
      volatilityScore: parseFloat(s.volatilityScore.toString()),
      momentumScore: parseFloat(s.momentumScore.toString()),
      trendScore: parseFloat(s.trendScore.toString()),
      riskPenalty: parseFloat(s.riskPenalty.toString()),
      totalScore: parseFloat(s.totalScore.toString()),
      weights: s.weights as any,
    }));

    const clusters = AssetScorer.assignClusters(scoredAssets, params.clustersCount);

    // ETAPA 4: Gerar ID para esta seleção
    const selectionRunId = `sel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // ETAPA 5: Salvar seleção
    const selectedAssets = selectedScores.map((s: any) => s.symbol);

    const selection = await prisma.assetSelection.create({
      data: {
        campaignId: params.campaignId,
        runId: selectionRunId,
        totalAssets: selectedScores.length,
        clustersCount: params.clustersCount!,
        assetsPerCluster,
        criteria: {
          minVolumeUsd: 10_000_000,
          minRealVolumeRatio: 0.70,
          maxSpread: 0.005,
          minDepth: 200_000,
          minHistoricalDays: 180,
          minATR: 0.01,
        },
        selectedAssets,
        status: 'ACTIVE',
        avgScore: selectedScores.reduce((sum: any, s: any) => sum + parseFloat(s.totalScore.toString()), 0) / selectedScores.length,
      },
    });

    // ETAPA 6: Salvar membros dos clusters
    const clusterMembers = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Buscar todas as métricas de uma vez para evitar múltiplas queries
    const allSymbols = selectedScores.map((s: any) => s.symbol);
    const allMetrics = await prisma.assetMetrics.findMany({
      where: {
        symbol: { in: allSymbols },
        date: today,
      },
    });
    
    // Criar mapa de métricas por símbolo para acesso rápido
    const metricsMap = new Map(allMetrics.map(m => [m.symbol, m]));
    
    // Manter conexão ativa
    await prisma.$queryRaw`SELECT 1`;
    
    for (const [clusterId, assets] of clusters.entries()) {
      for (let i = 0; i < assets.length; i++) {
        const asset = assets[i];
        const metrics = metricsMap.get(asset.symbol);

        clusterMembers.push({
          selectionId: selection.id,
          clusterId,
          symbol: asset.symbol,
          pairSymbol: asset.pairSymbol,
          score: asset.totalScore,
          rank: i + 1,
          volume24h: metrics?.volumeUsd || 0,
          volatility: metrics?.volatility7d || metrics?.volatility30d || null,
          momentum24h: metrics?.momentum24h || null,
        });
      }
    }

    await prisma.clusterMember.createMany({
      data: clusterMembers,
    });

    // ETAPA 7: Marcar seleções anteriores como SUPERSEDED
    await prisma.assetSelection.updateMany({
      where: {
        id: { not: selection.id },
        status: 'ACTIVE',
      },
      data: { status: 'SUPERSEDED' },
    });

    // ETAPA 8: Atualizar ranks nos scores em lotes
    const BATCH_SIZE = 25;
    for (let i = 0; i < selectedScores.length; i += BATCH_SIZE) {
      const batch = selectedScores.slice(i, i + BATCH_SIZE);
      console.log(`[Asset Selection] Atualizando ranks: lote ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(selectedScores.length / BATCH_SIZE)}...`);
      
      // Manter conexão ativa
      await prisma.$queryRaw`SELECT 1`;
      
      await Promise.all(
        batch.map((score: any, batchIndex: number) =>
          prisma.assetScore.update({
            where: { id: score.id },
            data: { 
              rank: i + batchIndex + 1,
              clusterId: Math.floor((i + batchIndex) / assetsPerCluster),
            },
          })
        )
      );
    }

    console.log(`[Asset Selection] Seleção concluída: ${selection.totalAssets} ativos em ${params.clustersCount} clusters`);

    // Preparar resposta com detalhes dos clusters
    const clusterDetails = Array.from(clusters.entries()).map(([clusterId, assets]) => ({
      clusterId,
      assetCount: assets.length,
      assets: assets.map(a => ({
        symbol: a.symbol,
        score: parseFloat(a.totalScore.toFixed(4)),
      })),
      avgScore: (assets.reduce((sum, a) => sum + a.totalScore, 0) / assets.length).toFixed(4),
    }));

    return NextResponse.json({
      success: true,
      selection: {
        runId: selectionRunId,
        totalAssets: selection.totalAssets,
        clustersCount: selection.clustersCount,
        assetsPerCluster: selection.assetsPerCluster,
        avgScore: parseFloat(selection.avgScore?.toString() || '0'),
      },
      clusters: clusterDetails,
      topAssets: selectedScores.slice(0, 20).map((s: any, i: number) => ({
        rank: i + 1,
        symbol: s.symbol,
        score: parseFloat(s.totalScore.toString()).toFixed(4),
        clusterId: Math.floor(i / assetsPerCluster),
      })),
    });

  } catch (error: any) {
    console.error('[Asset Selection] Erro:', error);
    return NextResponse.json(
      { error: 'Erro ao executar seleção', details: error.message },
      { status: 500 }
    );
  }
}
