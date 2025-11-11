
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/db';
import {
  calculateReportMetrics,
  generateInsightsAndRecommendations,
  generateReportSummary,
} from '@/lib/reporting/report-generator';
import { Decimal } from '@prisma/client/runtime/library';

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
    const { type, startDate: startDateStr, endDate: endDateStr } = body;

    // Parse dates
    const startDate = startDateStr ? new Date(startDateStr) : new Date();
    const endDate = endDateStr ? new Date(endDateStr) : new Date();

    // Auto-calculate dates based on type
    if (type === 'daily' && !startDateStr) {
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else if (type === 'weekly' && !startDateStr) {
      startDate.setDate(startDate.getDate() - 7);
    } else if (type === 'monthly' && !startDateStr) {
      startDate.setMonth(startDate.getMonth() - 1);
    }

    // Calculate metrics
    const metrics = await calculateReportMetrics(user.id, startDate, endDate);

    // Generate insights and recommendations
    const { insights, recommendations } = await generateInsightsAndRecommendations(metrics, user.id);

    // Generate summary
    const summary = await generateReportSummary(metrics);

    // Format period string
    const period = `${startDate.toLocaleDateString('pt-BR')} - ${endDate.toLocaleDateString('pt-BR')}`;

    // Save report to database
    const report = await prisma.performanceReport.create({
      data: {
        userId: user.id,
        type: type || 'custom',
        period,
        startDate,
        endDate,
        initialBalance: new Decimal(metrics.initialBalance),
        finalBalance: new Decimal(metrics.finalBalance),
        netPnL: new Decimal(metrics.netPnL),
        netPnLPercent: new Decimal(metrics.netPnLPercent),
        totalProfit: new Decimal(metrics.totalProfit),
        totalLoss: new Decimal(metrics.totalLoss),
        profitFactor: metrics.profitFactor > 0 ? new Decimal(metrics.profitFactor) : null,
        totalTrades: metrics.totalTrades,
        winningTrades: metrics.winningTrades,
        losingTrades: metrics.losingTrades,
        winRate: metrics.winRate > 0 ? new Decimal(metrics.winRate) : null,
        avgWin: metrics.avgWin > 0 ? new Decimal(metrics.avgWin) : null,
        avgLoss: metrics.avgLoss !== 0 ? new Decimal(Math.abs(metrics.avgLoss)) : null,
        largestWin: metrics.largestWin > 0 ? new Decimal(metrics.largestWin) : null,
        largestLoss: metrics.largestLoss !== 0 ? new Decimal(Math.abs(metrics.largestLoss)) : null,
        avgTradeSize: metrics.avgTradeSize > 0 ? new Decimal(metrics.avgTradeSize) : null,
        avgHoldingTime: metrics.avgHoldingTime || null,
        maxDrawdown: metrics.maxDrawdown > 0 ? new Decimal(metrics.maxDrawdown) : null,
        sharpeRatio: metrics.sharpeRatio > 0 ? new Decimal(metrics.sharpeRatio) : null,
        volatility: metrics.volatility > 0 ? new Decimal(metrics.volatility) : null,
        totalFees: new Decimal(metrics.totalFees),
        totalSlippage: new Decimal(metrics.totalSlippage),
        assetPerformance: metrics.assetPerformance,
        clusterPerformance: metrics.clusterPerformance,
        aiRecommendations: metrics.aiRecommendations,
        aiAccepted: metrics.aiAccepted,
        aiSuccessRate: metrics.aiSuccessRate > 0 ? new Decimal(metrics.aiSuccessRate) : null,
        summary,
        insights,
        recommendations,
        deliveryStatus: 'pending',
        deliveredVia: [],
      },
    });

    return NextResponse.json({
      success: true,
      report: {
        ...report,
        // Convert Decimal to number for JSON serialization
        initialBalance: report.initialBalance.toNumber(),
        finalBalance: report.finalBalance.toNumber(),
        netPnL: report.netPnL.toNumber(),
        netPnLPercent: report.netPnLPercent.toNumber(),
        totalProfit: report.totalProfit.toNumber(),
        totalLoss: report.totalLoss.toNumber(),
        profitFactor: report.profitFactor?.toNumber(),
        winRate: report.winRate?.toNumber(),
        avgWin: report.avgWin?.toNumber(),
        avgLoss: report.avgLoss?.toNumber(),
        largestWin: report.largestWin?.toNumber(),
        largestLoss: report.largestLoss?.toNumber(),
        avgTradeSize: report.avgTradeSize?.toNumber(),
        maxDrawdown: report.maxDrawdown?.toNumber(),
        sharpeRatio: report.sharpeRatio?.toNumber(),
        volatility: report.volatility?.toNumber(),
        totalFees: report.totalFees.toNumber(),
        totalSlippage: report.totalSlippage.toNumber(),
        aiSuccessRate: report.aiSuccessRate?.toNumber(),
      },
    });
  } catch (error: any) {
    console.error('[Reports API] Error generating report:', error);
    return NextResponse.json(
      { error: 'Erro ao gerar relatório', details: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit') || '10');

    const reports = await prisma.performanceReport.findMany({
      where: {
        userId: user.id,
        ...(type && { type }),
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });

    // Convert Decimals to numbers
    const serializedReports = reports.map((report: any) => ({
      ...report,
      initialBalance: report.initialBalance.toNumber(),
      finalBalance: report.finalBalance.toNumber(),
      netPnL: report.netPnL.toNumber(),
      netPnLPercent: report.netPnLPercent.toNumber(),
      totalProfit: report.totalProfit.toNumber(),
      totalLoss: report.totalLoss.toNumber(),
      profitFactor: report.profitFactor?.toNumber(),
      winRate: report.winRate?.toNumber(),
      avgWin: report.avgWin?.toNumber(),
      avgLoss: report.avgLoss?.toNumber(),
      largestWin: report.largestWin?.toNumber(),
      largestLoss: report.largestLoss?.toNumber(),
      avgTradeSize: report.avgTradeSize?.toNumber(),
      maxDrawdown: report.maxDrawdown?.toNumber(),
      sharpeRatio: report.sharpeRatio?.toNumber(),
      volatility: report.volatility?.toNumber(),
      totalFees: report.totalFees.toNumber(),
      totalSlippage: report.totalSlippage.toNumber(),
      aiSuccessRate: report.aiSuccessRate?.toNumber(),
    }));

    return NextResponse.json({ reports: serializedReports });
  } catch (error: any) {
    console.error('[Reports API] Error fetching reports:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar relatórios', details: error.message },
      { status: 500 }
    );
  }
}
