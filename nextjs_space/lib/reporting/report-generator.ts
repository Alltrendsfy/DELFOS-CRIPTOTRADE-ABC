
import { prisma } from '@/lib/db';
import { Decimal } from '@prisma/client/runtime/library';

export interface ReportMetrics {
  initialBalance: number;
  finalBalance: number;
  netPnL: number;
  netPnLPercent: number;
  totalProfit: number;
  totalLoss: number;
  profitFactor: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  largestWin: number;
  largestLoss: number;
  avgTradeSize: number;
  avgHoldingTime: number;
  maxDrawdown: number;
  sharpeRatio: number;
  volatility: number;
  totalFees: number;
  totalSlippage: number;
  assetPerformance: Record<string, any>;
  clusterPerformance: Record<string, any>;
  aiRecommendations: number;
  aiAccepted: number;
  aiSuccessRate: number;
}

export async function calculateReportMetrics(
  userId: string,
  startDate: Date,
  endDate: Date
): Promise<ReportMetrics> {
  // Get all trades in the period
  const trades = await prisma.trade.findMany({
    where: {
      userId,
      executedAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: {
      executedAt: 'asc',
    },
  });

  // Get balances
  const startBalances = await prisma.accountBalance.findMany({
    where: {
      userId,
      timestamp: { lte: startDate },
    },
    orderBy: { timestamp: 'desc' },
    take: 1,
  });

  const endBalances = await prisma.accountBalance.findMany({
    where: {
      userId,
      timestamp: { lte: endDate },
    },
    orderBy: { timestamp: 'desc' },
    take: 1,
  });

  // Calculate initial and final balances (in USD)
  const initialBalance = startBalances[0]
    ? parseFloat(startBalances[0].balance || '0')
    : 0;
  const finalBalance = endBalances[0]
    ? parseFloat(endBalances[0].balance || '0')
    : initialBalance;

  // Calculate P&L metrics
  let totalProfit = 0;
  let totalLoss = 0;
  let totalFees = 0;
  const wins: number[] = [];
  const losses: number[] = [];

  const assetPerformance: Record<string, any> = {};

  for (const trade of trades) {
    const pnl = trade.realizedPnL || 0;
    totalFees += trade.fee;

    if (pnl > 0) {
      totalProfit += pnl;
      wins.push(pnl);
    } else if (pnl < 0) {
      totalLoss += Math.abs(pnl);
      losses.push(pnl);
    }

    // Track per asset
    if (!assetPerformance[trade.symbol]) {
      assetPerformance[trade.symbol] = {
        symbol: trade.symbol,
        trades: 0,
        pnl: 0,
        wins: 0,
        losses: 0,
      };
    }
    assetPerformance[trade.symbol].trades++;
    assetPerformance[trade.symbol].pnl += pnl;
    if (pnl > 0) assetPerformance[trade.symbol].wins++;
    if (pnl < 0) assetPerformance[trade.symbol].losses++;
  }

  const netPnL = finalBalance - initialBalance;
  const netPnLPercent = initialBalance > 0 ? (netPnL / initialBalance) * 100 : 0;

  const totalTrades = trades.length;
  const winningTrades = wins.length;
  const losingTrades = losses.length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

  const avgWin = wins.length > 0 ? wins.reduce((a, b) => a + b, 0) / wins.length : 0;
  const avgLoss = losses.length > 0 ? losses.reduce((a, b) => a + b, 0) / losses.length : 0;

  const largestWin = wins.length > 0 ? Math.max(...wins) : 0;
  const largestLoss = losses.length > 0 ? Math.min(...losses) : 0;

  const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : 0;

  // AI Recommendations stats
  const aiRecommendations = await prisma.aIRecommendation.count({
    where: {
      userId,
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
  });

  const aiAccepted = await prisma.aIRecommendation.count({
    where: {
      userId,
      status: { in: ['accepted', 'executed'] },
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
  });

  const aiSuccessRate = aiRecommendations > 0 ? (aiAccepted / aiRecommendations) * 100 : 0;

  return {
    initialBalance,
    finalBalance,
    netPnL,
    netPnLPercent,
    totalProfit,
    totalLoss,
    profitFactor,
    totalTrades,
    winningTrades,
    losingTrades,
    winRate,
    avgWin,
    avgLoss,
    largestWin,
    largestLoss,
    avgTradeSize: totalTrades > 0 ? (totalProfit + totalLoss) / totalTrades : 0,
    avgHoldingTime: 0, // To be calculated from position data
    maxDrawdown: 0, // Simplified
    sharpeRatio: 0, // Simplified
    volatility: 0, // Simplified
    totalFees,
    totalSlippage: 0, // Simplified
    assetPerformance,
    clusterPerformance: {}, // To be calculated
    aiRecommendations,
    aiAccepted,
    aiSuccessRate,
  };
}

export async function generateInsightsAndRecommendations(
  metrics: ReportMetrics,
  userId: string
): Promise<{ insights: string[]; recommendations: string[] }> {
  const insights: string[] = [];
  const recommendations: string[] = [];

  // Analyze win rate
  if (metrics.winRate > 60) {
    insights.push(`✅ Excelente taxa de acerto: ${metrics.winRate.toFixed(1)}%`);
  } else if (metrics.winRate < 40) {
    insights.push(`⚠️ Taxa de acerto baixa: ${metrics.winRate.toFixed(1)}%`);
    recommendations.push('Revise sua estratégia de entrada e considere usar mais análise técnica');
  }

  // Analyze P&L
  if (metrics.netPnL > 0) {
    insights.push(`💰 Lucro líquido positivo: $${metrics.netPnL.toFixed(2)}`);
  } else {
    insights.push(`📉 Prejuízo no período: $${Math.abs(metrics.netPnL).toFixed(2)}`);
    recommendations.push('Reduza o tamanho das posições e foque em proteção de capital');
  }

  // Analyze profit factor
  if (metrics.profitFactor > 1.5) {
    insights.push(`📊 Profit Factor saudável: ${metrics.profitFactor.toFixed(2)}`);
  } else if (metrics.profitFactor < 1) {
    insights.push(`⚠️ Profit Factor negativo: ${metrics.profitFactor.toFixed(2)}`);
    recommendations.push('Melhore a relação risco/retorno das suas operações');
  }

  // AI recommendations usage
  if (metrics.aiSuccessRate > 50) {
    insights.push(`🤖 IA com boa performance: ${metrics.aiSuccessRate.toFixed(1)}% de aceitação`);
  }

  // Trading frequency
  if (metrics.totalTrades > 50) {
    insights.push(`📈 Alta frequência de trades: ${metrics.totalTrades} operações`);
    recommendations.push('Considere ser mais seletivo nas entradas para reduzir custos');
  } else if (metrics.totalTrades < 5) {
    insights.push(`📊 Baixa atividade de trading: ${metrics.totalTrades} operações`);
    recommendations.push('Busque mais oportunidades de entrada baseadas em sinais técnicos');
  }

  return { insights, recommendations };
}

export async function generateReportSummary(metrics: ReportMetrics): Promise<string> {
  const pnlStatus = metrics.netPnL >= 0 ? 'positivo' : 'negativo';
  const pnlEmoji = metrics.netPnL >= 0 ? '📈' : '📉';

  return `${pnlEmoji} Resumo do Período:

**Desempenho Financeiro:**
- P&L: $${metrics.netPnL.toFixed(2)} (${metrics.netPnLPercent.toFixed(2)}%)
- Capital: $${metrics.initialBalance.toFixed(2)} → $${metrics.finalBalance.toFixed(2)}
- Profit Factor: ${metrics.profitFactor.toFixed(2)}

**Estatísticas de Trading:**
- Total de Trades: ${metrics.totalTrades}
- Taxa de Acerto: ${metrics.winRate.toFixed(1)}%
- Maior Ganho: $${metrics.largestWin.toFixed(2)}
- Maior Perda: $${Math.abs(metrics.largestLoss).toFixed(2)}

**IA & Automação:**
- Recomendações Geradas: ${metrics.aiRecommendations}
- Taxa de Aceitação: ${metrics.aiSuccessRate.toFixed(1)}%

**Custos:**
- Taxas Totais: $${metrics.totalFees.toFixed(2)}`;
}
