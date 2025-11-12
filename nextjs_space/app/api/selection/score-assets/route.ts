
/**
 * API: Score Assets
 * POST /api/selection/score-assets
 * 
 * Calcula scores multi-fator e ranking dos ativos
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AssetScorer, AssetMetrics, ScoringWeights } from '@/lib/selection/asset-scorer';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const body = await request.json();
    const weights: ScoringWeights = body.weights || undefined;

    // Buscar métricas dos ativos que passaram no filtro de tradabilidade
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const assetMetrics = await prisma.assetMetrics.findMany({
      where: {
        date: today,
        passesTradability: true,
      },
      orderBy: { volumeUsd: 'desc' },
    });

    if (assetMetrics.length === 0) {
      return NextResponse.json(
        { error: 'Nenhum ativo encontrado. Execute primeiro o cálculo de métricas.' },
        { status: 400 }
      );
    }

    console.log(`[Asset Scorer] Calculando scores para ${assetMetrics.length} ativos...`);

    // Converter para formato do scorer
    const assets: AssetMetrics[] = assetMetrics.map((m: any) => ({
      symbol: m.symbol,
      pairSymbol: m.pairSymbol,
      volumeUsd: parseFloat(m.volumeUsd.toString()),
      volatility7d: m.volatility7d ? parseFloat(m.volatility7d.toString()) : null,
      volatility30d: m.volatility30d ? parseFloat(m.volatility30d.toString()) : null,
      momentum24h: m.momentum24h ? parseFloat(m.momentum24h.toString()) : null,
      momentum7d: m.momentum7d ? parseFloat(m.momentum7d.toString()) : null,
      trendStrength: m.trendStrength ? parseFloat(m.trendStrength.toString()) : null,
      atrDaily: m.atrDaily ? parseFloat(m.atrDaily.toString()) : null,
      spreadMid: m.spreadMid ? parseFloat(m.spreadMid.toString()) : null,
      currentPrice: parseFloat(m.currentPrice.toString()),
    }));

    // Calcular scores
    const scoredAssets = AssetScorer.scoreAssets(assets, weights);

    // Gerar ID único para esta execução
    const runId = `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Salvar scores no banco de dados em lotes
    const BATCH_SIZE = 20;
    const savedScores = [];
    
    for (let i = 0; i < scoredAssets.length; i += BATCH_SIZE) {
      const batch = scoredAssets.slice(i, i + BATCH_SIZE);
      console.log(`[Asset Scorer] Salvando lote ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(scoredAssets.length / BATCH_SIZE)}...`);
      
      // Manter conexão ativa com ping
      await prisma.$queryRaw`SELECT 1`;
      
      const batchResults = await Promise.all(
        batch.map((score, batchIndex) =>
          prisma.assetScore.create({
            data: {
              symbol: score.symbol,
              pairSymbol: score.pairSymbol,
              runId,
              volumeScore: score.volumeScore,
              volatilityScore: score.volatilityScore,
              momentumScore: score.momentumScore,
              trendScore: score.trendScore,
              riskPenalty: score.riskPenalty,
              totalScore: score.totalScore,
              weights: score.weights as any,
              rank: i + batchIndex + 1,
            },
          })
        )
      );
      
      savedScores.push(...batchResults);
    }

    console.log(`[Asset Scorer] Scores salvos. Top 10:`);
    scoredAssets.slice(0, 10).forEach((s, i) => {
      console.log(`  ${i + 1}. ${s.symbol}: ${s.totalScore.toFixed(4)}`);
    });

    return NextResponse.json({
      success: true,
      runId,
      summary: {
        totalAssets: scoredAssets.length,
        avgScore: (scoredAssets.reduce((sum, s) => sum + s.totalScore, 0) / scoredAssets.length).toFixed(4),
        top10: scoredAssets.slice(0, 10).map(s => ({
          symbol: s.symbol,
          score: parseFloat(s.totalScore.toFixed(4)),
        })),
      },
      scores: scoredAssets,
    });

  } catch (error: any) {
    console.error('[Asset Scorer] Erro:', error);
    return NextResponse.json(
      { error: 'Erro ao calcular scores', details: error.message },
      { status: 500 }
    );
  }
}
