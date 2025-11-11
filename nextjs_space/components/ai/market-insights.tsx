
'use client'

/**
 * Market Insights Component
 * Exibe análises e insights de mercado gerados pela IA
 */

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TrendingUp, AlertTriangle, Lightbulb, RefreshCw, Loader2, Brain } from 'lucide-react'
import { toast } from 'sonner'

interface Analysis {
  id: string
  type: string
  title: string
  summary: string
  content?: string
  insights: string[]
  warnings: string[]
  opportunities: string[]
  confidence?: number
  createdAt: string
  validUntil?: string
}

export function MarketInsights() {
  const [analyses, setAnalyses] = useState<Analysis[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedAnalysis, setSelectedAnalysis] = useState<Analysis | null>(null)

  // Carregar análises ao montar o componente
  useEffect(() => {
    loadAnalyses()
  }, [])

  const loadAnalyses = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/ai/analyze-market')
      const data = await response.json()

      if (response.ok) {
        setAnalyses(data.analyses || [])
      } else {
        toast.error('Erro ao carregar análises')
      }
    } catch (error) {
      console.error('Load analyses error:', error)
      toast.error('Erro ao carregar análises')
    } finally {
      setIsLoading(false)
    }
  }

  const generateNewAnalysis = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch('/api/ai/analyze-market', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'market_overview',
          scope: 'global',
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Análise gerada com sucesso!')
        setSelectedAnalysis(data.analysis)
        loadAnalyses() // Recarregar lista
      } else {
        toast.error('Erro ao gerar análise')
      }
    } catch (error) {
      console.error('Generate analysis error:', error)
      toast.error('Erro ao gerar análise')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Insights de Mercado</h2>
        </div>
        <Button onClick={generateNewAnalysis} disabled={isGenerating}>
          {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
          Gerar Nova Análise
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Lista de Análises */}
        <Card>
          <CardHeader>
            <CardTitle>Análises Recentes</CardTitle>
            <CardDescription>Últimas análises de mercado geradas</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : analyses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Nenhuma análise disponível</p>
                <p className="text-xs mt-2">Clique em "Gerar Nova Análise" para começar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {analyses.map((analysis) => (
                  <div
                    key={analysis.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors hover:bg-muted ${
                      selectedAnalysis?.id === analysis.id ? 'bg-muted border-primary' : ''
                    }`}
                    onClick={() => setSelectedAnalysis(analysis)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{analysis.title}</h4>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(analysis.createdAt).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      {analysis.confidence && (
                        <Badge variant="outline" className="text-xs">
                          {Math.round(analysis.confidence * 100)}%
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detalhes da Análise Selecionada */}
        <Card>
          <CardHeader>
            <CardTitle>Detalhes da Análise</CardTitle>
            {selectedAnalysis && (
              <CardDescription>
                Gerada em {new Date(selectedAnalysis.createdAt).toLocaleString('pt-BR')}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {!selectedAnalysis ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">Selecione uma análise para ver os detalhes</p>
              </div>
            ) : (
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="summary">Resumo</TabsTrigger>
                  <TabsTrigger value="insights">Insights</TabsTrigger>
                  <TabsTrigger value="risks">Riscos</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="space-y-4">
                  <div>
                    <h3 className="font-semibold mb-2">Análise Completa</h3>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {selectedAnalysis.content || selectedAnalysis.summary}
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="insights" className="space-y-3">
                  {selectedAnalysis.opportunities.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="h-4 w-4 text-green-500" />
                        <h4 className="font-semibold text-sm">Oportunidades</h4>
                      </div>
                      <ul className="space-y-2">
                        {selectedAnalysis.opportunities.map((opp, idx) => (
                          <li key={idx} className="text-sm text-muted-foreground pl-6 relative">
                            <span className="absolute left-0">•</span>
                            {opp}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {selectedAnalysis.insights.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Lightbulb className="h-4 w-4 text-yellow-500" />
                        <h4 className="font-semibold text-sm">Insights Chave</h4>
                      </div>
                      <ul className="space-y-2">
                        {selectedAnalysis.insights.map((insight, idx) => (
                          <li key={idx} className="text-sm text-muted-foreground pl-6 relative">
                            <span className="absolute left-0">•</span>
                            {insight}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="risks" className="space-y-3">
                  {selectedAnalysis.warnings.length > 0 ? (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <h4 className="font-semibold text-sm">Alertas de Risco</h4>
                      </div>
                      <ul className="space-y-2">
                        {selectedAnalysis.warnings.map((warning, idx) => (
                          <li key={idx} className="text-sm text-muted-foreground pl-6 relative">
                            <span className="absolute left-0">⚠️</span>
                            {warning}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p className="text-sm">Nenhum risco identificado nesta análise</p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
