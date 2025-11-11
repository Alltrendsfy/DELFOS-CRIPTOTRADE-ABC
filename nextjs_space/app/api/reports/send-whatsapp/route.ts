
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { whatsappClient } from '@/lib/whatsapp/client';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    const body = await request.json();
    const { reportId, phoneNumber } = body;

    if (!reportId || !phoneNumber) {
      return NextResponse.json(
        { error: 'reportId e phoneNumber são obrigatórios' },
        { status: 400 }
      );
    }

    // Fetch report
    const report = await prisma.performanceReport.findFirst({
      where: {
        id: reportId,
        userId: user.id,
      },
    });

    if (!report) {
      return NextResponse.json({ error: 'Relatório não encontrado' }, { status: 404 });
    }

    // Send via WhatsApp
    const result = await whatsappClient.sendDailyReport(
      phoneNumber,
      report.summary,
      `${process.env.NEXTAUTH_URL}/dashboard/reports/${report.id}`
    );

    if (result.success) {
      // Log WhatsApp message
      await prisma.whatsAppMessage.create({
        data: {
          userId: user.id,
          direction: 'outbound',
          messageType: 'text',
          content: report.summary,
          toPhone: phoneNumber,
          status: 'sent',
          whatsappId: result.messageId,
          reportId: report.id,
          sentAt: new Date(),
        },
      });

      // Update report delivery status
      await prisma.performanceReport.update({
        where: { id: report.id },
        data: {
          deliveryStatus: 'sent',
          deliveredVia: [...new Set([...report.deliveredVia, 'whatsapp'])],
          deliveredAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Relatório enviado via WhatsApp',
        messageId: result.messageId,
      });
    } else {
      return NextResponse.json(
        { error: 'Falha ao enviar WhatsApp', details: result.error },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('[WhatsApp API] Error sending report:', error);
    return NextResponse.json(
      { error: 'Erro ao enviar relatório', details: error.message },
      { status: 500 }
    );
  }
}
