
/**
 * Market Context Builder
 * Coleta dados de mercado para fornecer contexto ao assistente de IA
 */

import { prisma } from '@/lib/db'
import { krakenClient } from '@/lib/kraken'

export interface MarketContext {
  timestamp: Date
  topAssets: Array<{
    symbol: string
    price: string
    change24h: number
    volume24h: string
    volatility?: number
  }>
  userPositions?: Array<{
    symbol: string
    side: string
    entryPrice: number
    currentPrice?: number
    unrealizedPnL: number
  }>
  recentAnalyses?: Array<{
    type: string
    summary: string
    insights: string[]
  }>
  marketSentiment?: {
    overall: 'bullish' | 'bearish' | 'neutral'
    volatilityLevel: 'low' | 'medium' | 'high'
  }
}

/**
 * Coleta contexto de mercado atual
 */
export async function getMarketContext(userId?: string): Promise<MarketContext> {
  // Buscar top assets com métricas recentes
  const topAssets = await prisma.assetMetrics.findMany({
    where: {
      passesTradability: true,
    },
    orderBy: {
      volumeUsd: 'desc',
    },
    take: 10,
    select: {
      symbol: true,
      currentPrice: true,
      momentum24h: true,
      volume24h: true,
      volatility7d: true,
    },
  })

  const context: MarketContext = {
    timestamp: new Date(),
    topAssets: topAssets.map((asset: any) => ({
      symbol: asset.symbol,
      price: asset.currentPrice.toString(),
      change24h: asset.momentum24h ? parseFloat(asset.momentum24h.toString()) : 0,
      volume24h: asset.volume24h.toString(),
      volatility: asset.volatility7d ? parseFloat(asset.volatility7d.toString()) : undefined,
    })),
  }

  // Se houver userId, buscar posições do usuário
  if (userId) {
    const positions = await prisma.position.findMany({
      where: {
        userId,
        status: 'open',
      },
      orderBy: {
        openedAt: 'desc',
      },
      take: 10,
    })

    context.userPositions = positions.map((pos: any) => ({
      symbol: pos.symbol,
      side: pos.side,
      entryPrice: pos.entryPrice,
      currentPrice: pos.currentPrice || undefined,
      unrealizedPnL: pos.unrealizedPnL,
    }))

    // Buscar análises recentes
    const recentAnalyses = await prisma.aIAnalysis.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 3,
      select: {
        type: true,
        summary: true,
        insights: true,
      },
    })

    context.recentAnalyses = recentAnalyses
  }

  // Calcular sentimento de mercado baseado em mudanças de preço
  const avgChange = context.topAssets.reduce((acc, asset) => acc + asset.change24h, 0) / context.topAssets.length
  const avgVolatility = context.topAssets
    .filter((a) => a.volatility)
    .reduce((acc, asset) => acc + (asset.volatility || 0), 0) / context.topAssets.length

  context.marketSentiment = {
    overall: avgChange > 2 ? 'bullish' : avgChange < -2 ? 'bearish' : 'neutral',
    volatilityLevel: avgVolatility > 0.05 ? 'high' : avgVolatility > 0.02 ? 'medium' : 'low',
  }

  return context
}

/**
 * Formata contexto de mercado para prompt da IA
 */
export function formatMarketContextForPrompt(context: MarketContext): string {
  let prompt = `[CONTEXTO DE MERCADO - ${context.timestamp.toISOString()}]\n\n`

  // Top assets
  prompt += `### Top 10 Ativos por Volume:\n`
  context.topAssets.forEach((asset, idx) => {
    prompt += `${idx + 1}. ${asset.symbol}: $${asset.price} (24h: ${asset.change24h > 0 ? '+' : ''}${asset.change24h.toFixed(2)}%, Vol: $${parseFloat(asset.volume24h).toLocaleString()})\n`
  })

  // Sentimento de mercado
  if (context.marketSentiment) {
    prompt += `\n### Sentimento de Mercado:\n`
    prompt += `- Tendência: ${context.marketSentiment.overall === 'bullish' ? '📈 Alta' : context.marketSentiment.overall === 'bearish' ? '📉 Baixa' : '➡️ Neutro'}\n`
    prompt += `- Volatilidade: ${context.marketSentiment.volatilityLevel === 'high' ? '🔴 Alta' : context.marketSentiment.volatilityLevel === 'medium' ? '🟡 Média' : '🟢 Baixa'}\n`
  }

  // Posições do usuário
  if (context.userPositions && context.userPositions.length > 0) {
    prompt += `\n### Posições Abertas do Usuário:\n`
    context.userPositions.forEach((pos, idx) => {
      const pnlSign = pos.unrealizedPnL >= 0 ? '+' : ''
      prompt += `${idx + 1}. ${pos.symbol} (${pos.side.toUpperCase()}): Entrada $${pos.entryPrice}, P&L: ${pnlSign}$${pos.unrealizedPnL.toFixed(2)}\n`
    })
  }

  // Análises recentes
  if (context.recentAnalyses && context.recentAnalyses.length > 0) {
    prompt += `\n### Análises Recentes:\n`
    context.recentAnalyses.forEach((analysis, idx) => {
      prompt += `${idx + 1}. [${analysis.type}] ${analysis.summary}\n`
      if (analysis.insights.length > 0) {
        prompt += `   Insights: ${analysis.insights.join('; ')}\n`
      }
    })
  }

  return prompt
}

/**
 * Busca dados específicos de um ativo
 */
export async function getAssetDetails(symbol: string) {
  // Buscar métricas do asset
  const metrics = await prisma.assetMetrics.findFirst({
    where: {
      symbol,
    },
    orderBy: {
      timestamp: 'desc',
    },
  })

  // Buscar score do asset
  const score = await prisma.assetScore.findFirst({
    where: {
      symbol,
    },
    orderBy: {
      timestamp: 'desc',
    },
  })

  // Buscar dados de preço recentes
  const pairSymbol = `${symbol}USD`
  const pair = await prisma.tradingPair.findFirst({
    where: {
      symbol: pairSymbol,
    },
  })

  let ticker = null
  if (pair) {
    ticker = await prisma.tickerData.findFirst({
      where: {
        pairId: pair.id,
      },
    })
  }

  return {
    metrics,
    score,
    ticker,
  }
}
