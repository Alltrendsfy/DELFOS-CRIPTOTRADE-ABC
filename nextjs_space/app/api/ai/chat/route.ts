
/**
 * AI Chat API
 * Endpoint para conversação com o assistente DELFOS
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { getMarketContext, formatMarketContextForPrompt } from '@/lib/ai/market-context'
import { SYSTEM_PROMPT_BASE } from '@/lib/ai/prompts'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { message, conversationId } = body

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Mensagem inválida' }, { status: 400 })
    }

    // Buscar ou criar conversa
    let conversation: any
    if (conversationId) {
      conversation = await prisma.aIConversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },
        include: {
          messages: {
            orderBy: {
              createdAt: 'asc',
            },
            take: 10, // Últimas 10 mensagens para contexto
          },
        },
      })

      if (!conversation) {
        return NextResponse.json({ error: 'Conversa não encontrada' }, { status: 404 })
      }
    } else {
      // Criar nova conversa
      conversation = await prisma.aIConversation.create({
        data: {
          userId,
          title: message.substring(0, 50),
        },
        include: {
          messages: true,
        },
      })
    }

    // Buscar contexto de mercado
    const marketContext = await getMarketContext(userId)
    const marketContextPrompt = formatMarketContextForPrompt(marketContext)

    // Construir histórico de mensagens
    const messages: any[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT_BASE,
      },
      {
        role: 'system',
        content: marketContextPrompt,
      },
    ]

    // Adicionar histórico da conversa
    conversation.messages.forEach((msg: any) => {
      messages.push({
        role: msg.role,
        content: msg.content,
      })
    })

    // Adicionar mensagem atual do usuário
    messages.push({
      role: 'user',
      content: message,
    })

    // Salvar mensagem do usuário
    await prisma.aIMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'user',
        content: message,
        marketContext: marketContext as any,
      },
    })

    // Atualizar contador de mensagens
    await prisma.aIConversation.update({
      where: { id: conversation.id },
      data: {
        messageCount: { increment: 1 },
        lastContext: marketContext as any,
        updatedAt: new Date(),
      },
    })

    // Chamar LLM API com streaming
    const response = await fetch('https://apps.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.ABACUSAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4.1-mini',
        messages: messages,
        stream: true,
        max_tokens: 2000,
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.statusText}`)
    }

    // Buffer para acumular a resposta completa
    let fullResponse = ''

    // Criar stream de resposta
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        if (!reader) {
          controller.close()
          return
        }

        const decoder = new TextDecoder()
        const encoder = new TextEncoder()

        try {
          let partialRead = ''

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            partialRead += decoder.decode(value, { stream: true })
            let lines = partialRead.split('\n')
            partialRead = lines.pop() || ''

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6)

                if (data === '[DONE]') {
                  // Enviar sinal de conclusão para o frontend
                  controller.enqueue(encoder.encode('data: [DONE]\n\n'))
                  
                  // Salvar resposta completa do assistente
                  await prisma.aIMessage.create({
                    data: {
                      conversationId: conversation.id,
                      role: 'assistant',
                      content: fullResponse,
                      model: 'gpt-4.1-mini',
                      marketContext: marketContext as any,
                    },
                  })

                  // Atualizar conversa
                  await prisma.aIConversation.update({
                    where: { id: conversation.id },
                    data: {
                      messageCount: { increment: 1 },
                      updatedAt: new Date(),
                    },
                  })

                  controller.close()
                  return
                }

                try {
                  const parsed = JSON.parse(data)
                  const content = parsed.choices?.[0]?.delta?.content || ''

                  if (content) {
                    fullResponse += content
                    controller.enqueue(encoder.encode(`data: ${data}\n\n`))
                  }
                } catch (e) {
                  // Skip invalid JSON
                }
              }
            }
          }
        } catch (error) {
          console.error('Stream error:', error)
          controller.error(error)
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Conversation-Id': conversation.id,
      },
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// GET: Buscar conversas do usuário
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const conversationId = searchParams.get('conversationId')

    if (conversationId) {
      // Buscar conversa específica com mensagens
      const conversation = await prisma.aIConversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },
        include: {
          messages: {
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
      })

      if (!conversation) {
        return NextResponse.json({ error: 'Conversa não encontrada' }, { status: 404 })
      }

      return NextResponse.json({ conversation })
    } else {
      // Listar todas as conversas do usuário
      const conversations = await prisma.aIConversation.findMany({
        where: {
          userId,
          status: 'active',
        },
        orderBy: {
          updatedAt: 'desc',
        },
        take: 20,
        include: {
          messages: {
            orderBy: {
              createdAt: 'desc',
            },
            take: 1, // Última mensagem para preview
          },
        },
      })

      return NextResponse.json({ conversations })
    }
  } catch (error) {
    console.error('Get conversations error:', error)
    return NextResponse.json({ error: 'Erro ao buscar conversas' }, { status: 500 })
  }
}
