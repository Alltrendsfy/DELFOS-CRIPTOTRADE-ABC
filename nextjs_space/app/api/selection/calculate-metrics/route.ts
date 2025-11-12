
/**
 * API: Calculate Asset Metrics
 * POST /api/selection/calculate-metrics
 * 
 * Calcula métricas quantitativas para todos os ativos disponíveis
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { krakenClient } from '@/lib/kraken';
import { MetricsCalculator, AssetMetricsInput } from '@/lib/selection/metrics-calculator';

export async function POST(request: NextRequest) {
  try {
    // Autenticação
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    // Buscar todos os pares de trading ativos
    const tradingPairs = await prisma.tradingPair.findMany({
      where: { active: true },
      include: {
        tickers: {
          orderBy: { timestamp: 'desc' },
          take: 1,
        },
      },
    });

    console.log(`[Metrics Calculator] Processando ${tradingPairs.length} pares...`);

    const metricsResults: any[] = [];
    const errors: any[] = [];
    const BATCH_SIZE = 10; // Processar em lotes de 10
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Processar cada par em lotes
    for (let i = 0; i < tradingPairs.length; i += BATCH_SIZE) {
      const batch = tradingPairs.slice(i, i + BATCH_SIZE);
      console.log(`[Metrics Calculator] Processando lote ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(tradingPairs.length / BATCH_SIZE)}...`);
      
      // Manter conexão ativa com ping
      await prisma.$queryRaw`SELECT 1`;
      
      // Processar lote em paralelo
      await Promise.all(
        batch.map(async (pair) => {
          try {
            const ticker = pair.tickers[0];
            
            if (!ticker) {
              console.warn(`[Metrics Calculator] Sem dados de ticker para ${pair.symbol}`);
              return;
            }

            // Preparar input para cálculo de métricas
            const input: AssetMetricsInput = {
              symbol: pair.baseAsset,
              pairSymbol: pair.symbol,
              currentPrice: parseFloat(ticker.lastPrice),
              volume24h: parseFloat(ticker.volume24h),
              high24h: parseFloat(ticker.high24h),
              low24h: parseFloat(ticker.low24h),
              bidPrice: parseFloat(ticker.bidPrice),
              askPrice: parseFloat(ticker.askPrice),
              // TODO: Buscar dados históricos para cálculos avançados
            };

            // Calcular métricas
            const metrics = MetricsCalculator.calculateMetrics(input);

            // Salvar no banco de dados
            const saved = await prisma.assetMetrics.upsert({
              where: {
                symbol_date: {
                  symbol: input.symbol,
                  date: today,
                },
              },
              create: {
                symbol: input.symbol,
                pairSymbol: input.pairSymbol,
                date: today,
                volume24h: metrics.volumeUsd,
                volumeUsd: metrics.volumeUsd,
                realVolumeRatio: metrics.realVolumeRatio,
                spreadMid: metrics.spreadMid,
                depthTop10: metrics.depthTop10,
                atrDaily: metrics.atrDaily,
                volatility7d: metrics.volatility7d,
                volatility30d: metrics.volatility30d,
                momentum24h: metrics.momentum24h,
                momentum7d: metrics.momentum7d,
                trendStrength: metrics.trendStrength,
                ema12: metrics.ema12,
                ema36: metrics.ema36,
                sma50: metrics.sma50,
                sma200: metrics.sma200,
                currentPrice: metrics.currentPrice,
                high24h: metrics.high24h,
                low24h: metrics.low24h,
                historicalDays: metrics.historicalDays,
                passesTradability: metrics.passesTradability,
              },
              update: {
                volume24h: metrics.volumeUsd,
                volumeUsd: metrics.volumeUsd,
                realVolumeRatio: metrics.realVolumeRatio,
                spreadMid: metrics.spreadMid,
                depthTop10: metrics.depthTop10,
                atrDaily: metrics.atrDaily,
                volatility7d: metrics.volatility7d,
                volatility30d: metrics.volatility30d,
                momentum24h: metrics.momentum24h,
                momentum7d: metrics.momentum7d,
                trendStrength: metrics.trendStrength,
                ema12: metrics.ema12,
                ema36: metrics.ema36,
                sma50: metrics.sma50,
                sma200: metrics.sma200,
                currentPrice: metrics.currentPrice,
                high24h: metrics.high24h,
                low24h: metrics.low24h,
                historicalDays: metrics.historicalDays,
                passesTradability: metrics.passesTradability,
                updatedAt: new Date(),
              },
            });

            metricsResults.push({
              symbol: input.symbol,
              passesTradability: metrics.passesTradability,
              volumeUsd: metrics.volumeUsd,
            });

          } catch (error: any) {
            console.error(`[Metrics Calculator] Erro ao processar ${pair.symbol}:`, error);
            errors.push({
              symbol: pair.symbol,
              error: error.message,
            });
          }
        })
      );
    }

    // Estatísticas
    const passedCount = metricsResults.filter(m => m.passesTradability).length;
    const failedCount = metricsResults.length - passedCount;

    console.log(`[Metrics Calculator] Concluído: ${passedCount} passaram, ${failedCount} falharam`);

    return NextResponse.json({
      success: true,
      summary: {
        total: metricsResults.length,
        passed: passedCount,
        failed: failedCount,
        errors: errors.length,
      },
      results: metricsResults,
      errors: errors.length > 0 ? errors : undefined,
    });

  } catch (error: any) {
    console.error('[Metrics Calculator] Erro geral:', error);
    return NextResponse.json(
      { error: 'Erro ao calcular métricas', details: error.message },
      { status: 500 }
    );
  }
}
