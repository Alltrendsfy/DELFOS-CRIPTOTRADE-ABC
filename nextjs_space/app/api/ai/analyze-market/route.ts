
/**
 * Market Analysis API
 * Gera análises inteligentes de mercado usando IA
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getMarketContext, formatMarketContextForPrompt, getAssetDetails } from '@/lib/ai/market-context'
import { ANALYSIS_PROMPT, ASSET_ANALYSIS_PROMPT } from '@/lib/ai/prompts'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { type = 'market_overview', symbol, scope = 'global' } = body

    // Buscar contexto de mercado
    const marketContext = await getMarketContext(userId)
    const marketContextPrompt = formatMarketContextForPrompt(marketContext)

    let analysisPrompt = ANALYSIS_PROMPT
    let title = 'Análise de Mercado'

    // Análise específica de ativo
    if (type === 'asset_analysis' && symbol) {
      const assetDetails = await getAssetDetails(symbol)

      let assetContext = `\n### Dados do Ativo ${symbol}:\n`

      if (assetDetails.metrics) {
        assetContext += `- Preço Atual: $${assetDetails.metrics.currentPrice}\n`
        assetContext += `- Volume 24h: $${assetDetails.metrics.volumeUsd}\n`
        assetContext += `- Volatilidade 7d: ${assetDetails.metrics.volatility7d ? (parseFloat(assetDetails.metrics.volatility7d.toString()) * 100).toFixed(2) : 'N/A'}%\n`
        assetContext += `- Momentum 24h: ${assetDetails.metrics.momentum24h ? (parseFloat(assetDetails.metrics.momentum24h.toString()) * 100).toFixed(2) : 'N/A'}%\n`
      }

      if (assetDetails.score) {
        assetContext += `- Score Total: ${assetDetails.score.totalScore}\n`
        assetContext += `- Ranking: #${assetDetails.score.rank || 'N/A'}\n`
      }

      if (assetDetails.ticker) {
        assetContext += `- Bid: $${assetDetails.ticker.bidPrice}\n`
        assetContext += `- Ask: $${assetDetails.ticker.askPrice}\n`
        assetContext += `- Spread: ${assetDetails.ticker.spread ? assetDetails.ticker.spread.toFixed(4) : 'N/A'}%\n`
      }

      analysisPrompt = ASSET_ANALYSIS_PROMPT(symbol) + assetContext
      title = `Análise de ${symbol}`
    }

    // Construir mensagens para LLM
    const messages = [
      {
        role: 'system',
        content: `Você é um analista experiente de mercado de criptomoedas. Forneça análises detalhadas, objetivas e acionáveis.`,
      },
      {
        role: 'system',
        content: marketContextPrompt,
      },
      {
        role: 'user',
        content: analysisPrompt,
      },
    ]

    // Chamar LLM API
    const response = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: messages,
        max_tokens: 1500,
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.statusText}`)
    }

    const data = await response.json()
    const analysisContent = data.choices?.[0]?.message?.content || 'Análise indisponível'

    // Extrair insights básicos do texto
    const insights: string[] = []
    const warnings: string[] = []
    const opportunities: string[] = []

    // Parse simples para extrair insights (pode ser melhorado)
    const lines = analysisContent.split('\n')
    lines.forEach((line: string) => {
      if (line.includes('📈') || line.includes('oportunidade')) {
        opportunities.push(line.trim())
      }
      if (line.includes('⚠️') || line.includes('risco') || line.includes('cuidado')) {
        warnings.push(line.trim())
      }
      if (line.includes('💡') || line.includes('insight') || line.includes('destaque')) {
        insights.push(line.trim())
      }
    })

    // Salvar análise no banco de dados
    const analysis = await prisma.aIAnalysis.create({
      data: {
        userId,
        type,
        scope,
        symbol: symbol || null,
        title,
        summary: analysisContent.substring(0, 500),
        details: {
          fullAnalysis: analysisContent,
          marketContext: JSON.parse(JSON.stringify(marketContext)),
        },
        insights: insights.length > 0 ? insights : ['Análise completa disponível'],
        warnings: warnings.length > 0 ? warnings : [],
        opportunities: opportunities.length > 0 ? opportunities : [],
        metrics: JSON.parse(JSON.stringify(marketContext)) as any,
        model: 'gpt-4.1-mini',
        confidence: 0.8,
        status: 'completed',
        validUntil: new Date(Date.now() + 3600000), // Válido por 1 hora
      },
    })

    return NextResponse.json({
      success: true,
      analysis: {
        id: analysis.id,
        title: analysis.title,
        summary: analysis.summary,
        content: analysisContent,
        insights: analysis.insights,
        warnings: analysis.warnings,
        opportunities: analysis.opportunities,
        createdAt: analysis.createdAt,
        validUntil: analysis.validUntil,
      },
    })
  } catch (error) {
    console.error('Market analysis error:', error)
    return NextResponse.json({ error: 'Erro ao gerar análise de mercado' }, { status: 500 })
  }
}

// GET: Buscar análises anteriores
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const symbol = searchParams.get('symbol')

    const where: any = {
      userId,
      status: 'completed',
    }

    if (type) {
      where.type = type
    }

    if (symbol) {
      where.symbol = symbol
    }

    const analyses = await prisma.aIAnalysis.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      take: 10,
      select: {
        id: true,
        type: true,
        scope: true,
        symbol: true,
        title: true,
        summary: true,
        insights: true,
        warnings: true,
        opportunities: true,
        confidence: true,
        createdAt: true,
        validUntil: true,
      },
    })

    return NextResponse.json({ analyses })
  } catch (error) {
    console.error('Get analyses error:', error)
    return NextResponse.json({ error: 'Erro ao buscar análises' }, { status: 500 })
  }
}
