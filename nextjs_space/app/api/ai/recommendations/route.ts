
/**
 * AI Recommendations API
 * Gera recomendações de trading usando IA
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getMarketContext, formatMarketContextForPrompt } from '@/lib/ai/market-context'
import { RECOMMENDATION_PROMPT } from '@/lib/ai/prompts'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { symbols } = body // Array opcional de símbolos específicos

    // Buscar contexto de mercado
    const marketContext = await getMarketContext(userId)
    const marketContextPrompt = formatMarketContextForPrompt(marketContext)

    // Construir prompt para recomendações
    let prompt = RECOMMENDATION_PROMPT

    if (symbols && symbols.length > 0) {
      prompt += `\n\nFoque nas seguintes criptomoedas: ${symbols.join(', ')}`
    }

    // Construir mensagens para LLM
    const messages = [
      {
        role: 'system',
        content: `Você é um trader experiente especializado em análise técnica e gestão de risco. Forneça recomendações objetivas e bem fundamentadas.`,
      },
      {
        role: 'system',
        content: marketContextPrompt,
      },
      {
        role: 'user',
        content: prompt,
      },
    ]

    // Chamar LLM API com JSON response
    const response = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: messages,
        max_tokens: 2000,
        temperature: 0.7,
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.statusText}`)
    }

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content

    if (!content) {
      throw new Error('Resposta vazia da API')
    }

    // Parse JSON
    let recommendationsData
    try {
      recommendationsData = JSON.parse(content)
    } catch (parseError) {
      console.error('JSON parse error:', parseError)
      throw new Error('Erro ao processar recomendações')
    }

    const recommendations = recommendationsData.recommendations || []

    // Salvar recomendações no banco de dados
    const savedRecommendations = []

    for (const rec of recommendations) {
      const saved = await prisma.aIRecommendation.create({
        data: {
          userId,
          type: 'entry',
          symbol: rec.symbol,
          action: rec.action,
          suggestedPrice: rec.suggestedPrice || null,
          stopLoss: rec.stopLoss || null,
          takeProfit: rec.takeProfit || null,
          positionSize: rec.positionSize || null,
          reasoning: rec.reasoning || 'Análise técnica e contexto de mercado',
          confidence: rec.confidence || 0.5,
          marketConditions: marketContext as any,
          model: 'gpt-4.1-mini',
          status: 'pending',
          validUntil: new Date(Date.now() + 86400000), // Válido por 24h
        },
      })

      savedRecommendations.push(saved)
    }

    return NextResponse.json({
      success: true,
      count: savedRecommendations.length,
      recommendations: savedRecommendations,
    })
  } catch (error) {
    console.error('Recommendations error:', error)
    return NextResponse.json({ error: 'Erro ao gerar recomendações' }, { status: 500 })
  }
}

// GET: Buscar recomendações
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'pending'
    const symbol = searchParams.get('symbol')

    const where: any = {
      userId,
      status,
    }

    if (symbol) {
      where.symbol = symbol
    }

    const recommendations = await prisma.aIRecommendation.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      take: 20,
    })

    return NextResponse.json({ recommendations })
  } catch (error) {
    console.error('Get recommendations error:', error)
    return NextResponse.json({ error: 'Erro ao buscar recomendações' }, { status: 500 })
  }
}

// PATCH: Atualizar status de recomendação
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { recommendationId, status, userFeedback } = body

    // Verificar se recomendação pertence ao usuário
    const recommendation = await prisma.aIRecommendation.findFirst({
      where: {
        id: recommendationId,
        userId,
      },
    })

    if (!recommendation) {
      return NextResponse.json({ error: 'Recomendação não encontrada' }, { status: 404 })
    }

    // Atualizar recomendação
    const updated = await prisma.aIRecommendation.update({
      where: { id: recommendationId },
      data: {
        status,
        userFeedback: userFeedback || recommendation.userFeedback,
        updatedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      recommendation: updated,
    })
  } catch (error) {
    console.error('Update recommendation error:', error)
    return NextResponse.json({ error: 'Erro ao atualizar recomendação' }, { status: 500 })
  }
}
