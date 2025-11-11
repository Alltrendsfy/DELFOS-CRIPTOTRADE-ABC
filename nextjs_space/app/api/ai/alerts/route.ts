
/**
 * AI Alerts API
 * Gerencia alertas inteligentes
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/db'

// GET: Buscar alertas do usuário
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const severity = searchParams.get('severity')

    const where: any = {
      userId,
    }

    if (status) {
      where.status = status
    }

    if (severity) {
      where.severity = severity
    }

    const alerts = await prisma.aIAlert.findMany({
      where,
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      take: 50,
    })

    // Contar novos alertas
    const newAlertsCount = await prisma.aIAlert.count({
      where: {
        userId,
        status: 'new',
      },
    })

    return NextResponse.json({
      alerts,
      newAlertsCount,
    })
  } catch (error) {
    console.error('Get alerts error:', error)
    return NextResponse.json({ error: 'Erro ao buscar alertas' }, { status: 500 })
  }
}

// POST: Criar novo alerta
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { type, severity, priority = 5, title, message, symbol, positionId, suggestedAction, actionRequired = false, source = 'ai_assistant' } = body

    if (!type || !severity || !title || !message) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 })
    }

    const alert = await prisma.aIAlert.create({
      data: {
        userId,
        type,
        severity,
        priority,
        title,
        message,
        symbol: symbol || null,
        positionId: positionId || null,
        suggestedAction: suggestedAction || null,
        actionRequired,
        source,
        status: 'new',
      },
    })

    return NextResponse.json({
      success: true,
      alert,
    })
  } catch (error) {
    console.error('Create alert error:', error)
    return NextResponse.json({ error: 'Erro ao criar alerta' }, { status: 500 })
  }
}

// PATCH: Atualizar status do alerta
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const body = await request.json()
    const { alertId, status } = body

    if (!alertId || !status) {
      return NextResponse.json({ error: 'Dados inválidos' }, { status: 400 })
    }

    // Verificar se alerta pertence ao usuário
    const alert = await prisma.aIAlert.findFirst({
      where: {
        id: alertId,
        userId,
      },
    })

    if (!alert) {
      return NextResponse.json({ error: 'Alerta não encontrado' }, { status: 404 })
    }

    const updateData: any = {
      status,
      updatedAt: new Date(),
    }

    if (status === 'read' && !alert.readAt) {
      updateData.readAt = new Date()
    }

    if (status === 'acted' && !alert.actedAt) {
      updateData.actedAt = new Date()
    }

    const updated = await prisma.aIAlert.update({
      where: { id: alertId },
      data: updateData,
    })

    return NextResponse.json({
      success: true,
      alert: updated,
    })
  } catch (error) {
    console.error('Update alert error:', error)
    return NextResponse.json({ error: 'Erro ao atualizar alerta' }, { status: 500 })
  }
}

// DELETE: Deletar múltiplos alertas
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    if (action === 'clear_read') {
      // Deletar todos os alertas lidos
      await prisma.aIAlert.deleteMany({
        where: {
          userId,
          status: { in: ['read', 'dismissed'] },
        },
      })

      return NextResponse.json({
        success: true,
        message: 'Alertas lidos removidos',
      })
    }

    return NextResponse.json({ error: 'Ação inválida' }, { status: 400 })
  } catch (error) {
    console.error('Delete alerts error:', error)
    return NextResponse.json({ error: 'Erro ao deletar alertas' }, { status: 500 })
  }
}
