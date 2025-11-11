
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Activity,
  BarChart3,
  Download,
  Send,
  Calendar,
  Loader2,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';

interface PerformanceReport {
  id: string;
  type: string;
  period: string;
  startDate: string;
  endDate: string;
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
  totalFees: number;
  aiRecommendations: number;
  aiAccepted: number;
  aiSuccessRate: number;
  summary: string;
  insights: string[];
  recommendations: string[];
  deliveryStatus: string;
  deliveredVia: string[];
  createdAt: string;
}

export default function PerformanceDashboard() {
  const [reports, setReports] = useState<PerformanceReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<PerformanceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    try {
      setLoading(true);
      const response = await fetch('/api/reports/generate?limit=10');
      const data = await response.json();

      if (data.reports) {
        setReports(data.reports);
        if (data.reports.length > 0 && !selectedReport) {
          setSelectedReport(data.reports[0]);
        }
      }
    } catch (error) {
      console.error('Error loading reports:', error);
      toast.error('Erro ao carregar relatórios');
    } finally {
      setLoading(false);
    }
  }

  async function generateReport(type: string) {
    try {
      setGenerating(true);
      toast.info(`Gerando relatório ${type}...`);

      const response = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Relatório gerado com sucesso!');
        await loadReports();
      } else {
        toast.error(data.error || 'Erro ao gerar relatório');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Erro ao gerar relatório');
    } finally {
      setGenerating(false);
    }
  }

  async function sendViaWhatsApp() {
    if (!selectedReport) return;

    const phone = prompt('Digite o número do WhatsApp (com código do país):');
    if (!phone) return;

    try {
      setSendingWhatsApp(true);
      const response = await fetch('/api/reports/send-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId: selectedReport.id,
          phoneNumber: phone,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Relatório enviado via WhatsApp!');
      } else {
        toast.error(data.error || 'Erro ao enviar WhatsApp');
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      toast.error('Erro ao enviar WhatsApp');
    } finally {
      setSendingWhatsApp(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Performance & Relatórios</h2>
          <p className="text-muted-foreground">
            Acompanhe métricas, insights e gere relatórios detalhados
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => generateReport('daily')}
            disabled={generating}
          >
            {generating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Calendar className="mr-2 h-4 w-4" />
            )}
            Diário
          </Button>
          <Button
            variant="outline"
            onClick={() => generateReport('weekly')}
            disabled={generating}
          >
            Semanal
          </Button>
          <Button
            variant="outline"
            onClick={() => generateReport('monthly')}
            disabled={generating}
          >
            Mensal
          </Button>
        </div>
      </div>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">Nenhum relatório gerado</p>
            <p className="text-sm text-muted-foreground mb-4">
              Clique em um dos botões acima para gerar seu primeiro relatório
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Reports List */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Histórico de Relatórios</CardTitle>
              <CardDescription>{reports.length} relatórios disponíveis</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedReport?.id === report.id
                      ? 'bg-primary/10 border-primary'
                      : 'hover:bg-muted'
                  }`}
                  onClick={() => setSelectedReport(report)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Badge variant={report.type === 'daily' ? 'default' : 'secondary'}>
                      {report.type}
                    </Badge>
                    {report.netPnL >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  <p className="text-sm font-medium">{report.period}</p>
                  <p
                    className={`text-sm ${
                      report.netPnL >= 0 ? 'text-green-500' : 'text-red-500'
                    }`}
                  >
                    {report.netPnL >= 0 ? '+' : ''}${report.netPnL.toFixed(2)} (
                    {report.netPnLPercent.toFixed(2)}%)
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Report Details */}
          {selectedReport && (
            <div className="lg:col-span-2 space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      P&L Total
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p
                      className={`text-2xl font-bold ${
                        selectedReport.netPnL >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}
                    >
                      ${selectedReport.netPnL.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedReport.netPnLPercent.toFixed(2)}%
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Activity className="h-4 w-4" />
                      Trades
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{selectedReport.totalTrades}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedReport.winRate.toFixed(1)}% win rate
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Profit Factor
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {selectedReport.profitFactor?.toFixed(2) || '0.00'}
                    </p>
                    <p className="text-xs text-muted-foreground">Ideal: &gt; 1.5</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      IA Success
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">
                      {selectedReport.aiSuccessRate?.toFixed(1) || '0'}%
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedReport.aiAccepted}/{selectedReport.aiRecommendations}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Detailed Report */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Relatório Detalhado</CardTitle>
                      <CardDescription>{selectedReport.period}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={sendViaWhatsApp}
                        disabled={sendingWhatsApp}
                      >
                        {sendingWhatsApp ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="mr-2 h-4 w-4" />
                        )}
                        WhatsApp
                      </Button>
                      <Button variant="outline" size="sm">
                        <Download className="mr-2 h-4 w-4" />
                        PDF
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="summary">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="summary">Resumo</TabsTrigger>
                      <TabsTrigger value="insights">Insights</TabsTrigger>
                      <TabsTrigger value="recommendations">Recomendações</TabsTrigger>
                    </TabsList>

                    <TabsContent value="summary" className="space-y-4 mt-4">
                      <div className="whitespace-pre-wrap font-mono text-sm bg-muted p-4 rounded-lg">
                        {selectedReport.summary}
                      </div>
                    </TabsContent>

                    <TabsContent value="insights" className="space-y-3 mt-4">
                      {selectedReport.insights.map((insight, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg"
                        >
                          <BarChart3 className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                          <p className="text-sm">{insight}</p>
                        </div>
                      ))}
                    </TabsContent>

                    <TabsContent value="recommendations" className="space-y-3 mt-4">
                      {selectedReport.recommendations.map((rec, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-3 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg"
                        >
                          <Target className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                          <p className="text-sm">{rec}</p>
                        </div>
                      ))}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
