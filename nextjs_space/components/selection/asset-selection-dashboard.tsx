
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RefreshCw, TrendingUp, Activity, Layers } from 'lucide-react';
import { toast } from 'sonner';

interface Asset {
  symbol: string;
  pairSymbol: string;
  score: number;
  rank: number;
  volume24h: number;
  volatility: number | null;
  momentum24h: number | null;
}

interface Cluster {
  clusterId: number;
  assetCount: number;
  assets: Asset[];
  avgScore: string;
}

interface Selection {
  runId: string;
  timestamp: string;
  totalAssets: number;
  clustersCount: number;
  assetsPerCluster: number;
  avgScore: number;
  selectedAssets: string[];
}

export default function AssetSelectionDashboard() {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [activeCluster, setActiveCluster] = useState('cluster-0');

  useEffect(() => {
    // Tentar carregar seleção atual silenciosamente
    loadCurrentSelection().catch(() => {
      // Ignorar erros na carga inicial
    });
  }, []);

  const loadCurrentSelection = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/selection/current');
      
      if (response.ok) {
        const data = await response.json();
        setSelection(data.selection);
        setClusters(data.clusters);
      } else if (response.status === 404) {
        // Nenhuma seleção ativa - estado esperado inicial
        setSelection(null);
        setClusters([]);
      } else {
        console.warn('Erro ao carregar seleção:', response.status);
      }
    } catch (error) {
      // Silenciar erro se API não estiver disponível ainda
      console.warn('API de seleção não disponível:', error);
    } finally {
      setLoading(false);
    }
  };

  const runFullSelection = async () => {
    try {
      setCalculating(true);
      toast.info('Iniciando seleção de ativos...');

      // Etapa 0: Verificar e sincronizar dados do mercado
      toast.info('Verificando dados do mercado...');
      const syncStatusResponse = await fetch('/api/market/sync');
      const syncStatus = await syncStatusResponse.json();

      if (!syncStatus.success || syncStatus.data.pairsCount === 0) {
        toast.info('Sincronizando dados do mercado Kraken... (isso pode levar alguns minutos)');
        
        const syncResponse = await fetch('/api/market/sync', {
          method: 'POST',
        });

        if (!syncResponse.ok) {
          throw new Error('Erro ao sincronizar dados do mercado');
        }

        const syncData = await syncResponse.json();
        toast.success(`Mercado sincronizado: ${syncData.results.pairs?.count || 0} pares carregados`);
      }

      // Etapa 1: Calcular métricas
      toast.info('Calculando métricas dos ativos...');
      const metricsResponse = await fetch('/api/selection/calculate-metrics', {
        method: 'POST',
      });

      if (!metricsResponse.ok) {
        throw new Error('Erro ao calcular métricas');
      }

      const metricsData = await metricsResponse.json();
      toast.success(`Métricas calculadas: ${metricsData.summary.passed} ativos aprovados`);

      // Etapa 2: Calcular scores
      toast.info('Calculando scores dos ativos...');
      const scoresResponse = await fetch('/api/selection/score-assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (!scoresResponse.ok) {
        throw new Error('Erro ao calcular scores');
      }

      const scoresData = await scoresResponse.json();
      toast.success(`Scores calculados para ${scoresData.summary.totalAssets} ativos`);

      // Etapa 3: Executar seleção
      toast.info('Selecionando TOP 100 ativos e clusterizando...');
      const selectionResponse = await fetch('/api/selection/run-selection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetAssets: 100,
          clustersCount: 10,
        }),
      });

      if (!selectionResponse.ok) {
        throw new Error('Erro ao executar seleção');
      }

      const selectionData = await selectionResponse.json();
      toast.success('Seleção concluída com sucesso!');

      // Recarregar dados
      await loadCurrentSelection();

    } catch (error: any) {
      console.error('Erro na seleção:', error);
      toast.error(error.message || 'Erro ao executar seleção');
    } finally {
      setCalculating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-sm text-muted-foreground">Carregando seleção de ativos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Motor de Seleção de Ativos</h2>
          <p className="text-muted-foreground mt-1">
            Sistema quantitativo de seleção dos melhores 100 ativos para day trading
          </p>
        </div>
        <Button
          onClick={runFullSelection}
          disabled={calculating}
          size="lg"
        >
          {calculating ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Processando...
            </>
          ) : (
            <>
              <Activity className="mr-2 h-4 w-4" />
              Executar Seleção
            </>
          )}
        </Button>
      </div>

      {!selection ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center min-h-[300px] text-center">
            <Layers className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma seleção ativa</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
              Execute a primeira seleção de ativos para visualizar os melhores ativos
              identificados pelo algoritmo quantitativo.
            </p>
            <Button onClick={runFullSelection} disabled={calculating}>
              <Activity className="mr-2 h-4 w-4" />
              Iniciar Seleção
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ativos Selecionados</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{selection.totalAssets}</div>
                <p className="text-xs text-muted-foreground">
                  Distribuídos em {selection.clustersCount} clusters
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Score Médio</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {typeof selection.avgScore === 'number' ? selection.avgScore.toFixed(4) : '0.0000'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Qualidade da seleção
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Clusters</CardTitle>
                <Layers className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{selection.clustersCount}</div>
                <p className="text-xs text-muted-foreground">
                  {selection.assetsPerCluster} ativos por cluster
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Última Atualização</CardTitle>
                <RefreshCw className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Date(selection.timestamp).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(selection.timestamp).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Clusters Tabs */}
          <Card>
            <CardHeader>
              <CardTitle>Clusters de Ativos</CardTitle>
              <CardDescription>
                Ativos agrupados por similaridade e descorrelação
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeCluster} onValueChange={setActiveCluster} className="w-full">
                <TabsList className="grid w-full grid-cols-5 lg:grid-cols-10">
                  {clusters.map((cluster) => (
                    <TabsTrigger 
                      key={cluster.clusterId} 
                      value={`cluster-${cluster.clusterId}`}
                      data-testid={`cluster-${cluster.clusterId}-tab`}
                      aria-label={`Visualizar cluster ${cluster.clusterId}`}
                      onClick={() => setActiveCluster(`cluster-${cluster.clusterId}`)}
                    >
                      C{cluster.clusterId}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {clusters.map((cluster) => (
                  <TabsContent key={cluster.clusterId} value={`cluster-${cluster.clusterId}`} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">Cluster {cluster.clusterId}</h3>
                        <p className="text-sm text-muted-foreground">
                          {cluster.assetCount} ativos • Score médio: {cluster.avgScore}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {cluster.assets.map((asset) => (
                        <Card key={asset.symbol}>
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-base">{asset.symbol}</CardTitle>
                              <Badge variant="secondary">#{asset.rank}</Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Score:</span>
                              <span className="font-medium">
                                {typeof asset.score === 'number' ? asset.score.toFixed(4) : '0.0000'}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Volume 24h:</span>
                              <span className="font-medium">
                                ${typeof asset.volume24h === 'number' ? (asset.volume24h / 1_000_000).toFixed(1) : '0.0'}M
                              </span>
                            </div>
                            {asset.momentum24h !== null && (
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Momentum:</span>
                                <span
                                  className={`font-medium ${
                                    asset.momentum24h > 0 ? 'text-green-600' : 'text-red-600'
                                  }`}
                                >
                                  {(asset.momentum24h * 100).toFixed(2)}%
                                </span>
                              </div>
                            )}
                            {asset.volatility !== null && (
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Volatilidade:</span>
                                <span className="font-medium">
                                  {(asset.volatility * 100).toFixed(2)}%
                                </span>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
