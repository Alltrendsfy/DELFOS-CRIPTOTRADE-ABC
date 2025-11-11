
'use client'

/**
 * AI Recommendations Panel
 * Exibe e gerencia recomendações de trading geradas pela IA
 */

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { TrendingUp, TrendingDown, Target, Shield, CheckCircle, XCircle, Clock, Loader2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

interface Recommendation {
  id: string
  symbol: string
  action: string
  suggestedPrice: number | null
  stopLoss: number | null
  takeProfit: number | null
  positionSize: number | null
  reasoning: string
  confidence: number | null
  status: string
  createdAt: string
  validUntil: string | null
}

export function RecommendationsPanel() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedRec, setSelectedRec] = useState<Recommendation | null>(null)

  useEffect(() => {
    loadRecommendations()
  }, [])

  const loadRecommendations = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/ai/recommendations?status=pending')
      const data = await response.json()

      if (response.ok) {
        setRecommendations(data.recommendations || [])
      } else {
        toast.error('Erro ao carregar recomendações')
      }
    } catch (error) {
      console.error('Load recommendations error:', error)
      toast.error('Erro ao carregar recomendações')
    } finally {
      setIsLoading(false)
    }
  }

  const generateRecommendations = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      })

      const data = await response.json()

      if (response.ok) {
        toast.success(`${data.count} recomendações geradas!`)
        loadRecommendations()
      } else {
        toast.error('Erro ao gerar recomendações')
      }
    } catch (error) {
      console.error('Generate recommendations error:', error)
      toast.error('Erro ao gerar recomendações')
    } finally {
      setIsGenerating(false)
    }
  }

  const updateRecommendationStatus = async (id: string, status: string) => {
    try {
      const response = await fetch('/api/ai/recommendations', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recommendationId: id,
          status,
        }),
      })

      if (response.ok) {
        toast.success('Status atualizado!')
        loadRecommendations()
        setSelectedRec(null)
      } else {
        toast.error('Erro ao atualizar status')
      }
    } catch (error) {
      console.error('Update status error:', error)
      toast.error('Erro ao atualizar status')
    }
  }

  const getActionIcon = (action: string) => {
    return action === 'buy' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />
  }

  const getActionColor = (action: string) => {
    return action === 'buy' ? 'text-green-500' : 'text-red-500'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Recomendações de Trading</h2>
        </div>
        <Button onClick={generateRecommendations} disabled={isGenerating}>
          {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
          Gerar Recomendações
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : recommendations.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Nenhuma recomendação disponível</p>
              <p className="text-xs mt-2">Clique em "Gerar Recomendações" para receber sugestões de trading</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((rec) => (
            <Dialog key={rec.id} open={selectedRec?.id === rec.id} onOpenChange={(open) => !open && setSelectedRec(null)}>
              <DialogTrigger asChild>
                <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => setSelectedRec(rec)}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className={getActionColor(rec.action)}>{getActionIcon(rec.action)}</div>
                        <CardTitle className="text-lg">{rec.symbol}</CardTitle>
                      </div>
                      <Badge variant={rec.action === 'buy' ? 'default' : 'destructive'} className="text-xs">
                        {rec.action.toUpperCase()}
                      </Badge>
                    </div>
                    <CardDescription className="line-clamp-2">{rec.reasoning}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {rec.suggestedPrice && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Preço Sugerido:</span>
                          <span className="font-medium">${rec.suggestedPrice.toLocaleString()}</span>
                        </div>
                      )}
                      {rec.confidence && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Confiança:</span>
                          <Badge variant="outline">{Math.round(rec.confidence * 100)}%</Badge>
                        </div>
                      )}
                      <div className="flex justify-between text-xs text-muted-foreground pt-2 border-t">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(rec.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </DialogTrigger>

              <DialogContent className="max-w-2xl">
                {selectedRec && (
                  <>
                    <DialogHeader>
                      <div className="flex items-center gap-2">
                        <div className={getActionColor(selectedRec.action)}>{getActionIcon(selectedRec.action)}</div>
                        <DialogTitle>{selectedRec.symbol}</DialogTitle>
                        <Badge variant={selectedRec.action === 'buy' ? 'default' : 'destructive'}>
                          {selectedRec.action.toUpperCase()}
                        </Badge>
                      </div>
                      <DialogDescription>
                        Recomendação gerada em {new Date(selectedRec.createdAt).toLocaleString('pt-BR')}
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                      {/* Preços e Níveis */}
                      <div className="grid grid-cols-2 gap-4">
                        {selectedRec.suggestedPrice && (
                          <div className="p-3 border rounded-lg">
                            <div className="flex items-center gap-2 mb-1">
                              <Target className="h-4 w-4 text-primary" />
                              <span className="text-sm font-medium">Preço de Entrada</span>
                            </div>
                            <p className="text-2xl font-bold">${selectedRec.suggestedPrice.toLocaleString()}</p>
                          </div>
                        )}

                        {selectedRec.confidence && (
                          <div className="p-3 border rounded-lg">
                            <div className="flex items-center gap-2 mb-1">
                              <Sparkles className="h-4 w-4 text-yellow-500" />
                              <span className="text-sm font-medium">Confiança</span>
                            </div>
                            <p className="text-2xl font-bold">{Math.round(selectedRec.confidence * 100)}%</p>
                          </div>
                        )}

                        {selectedRec.stopLoss && (
                          <div className="p-3 border rounded-lg border-red-200 dark:border-red-900">
                            <div className="flex items-center gap-2 mb-1">
                              <Shield className="h-4 w-4 text-red-500" />
                              <span className="text-sm font-medium">Stop Loss</span>
                            </div>
                            <p className="text-xl font-bold text-red-500">${selectedRec.stopLoss.toLocaleString()}</p>
                          </div>
                        )}

                        {selectedRec.takeProfit && (
                          <div className="p-3 border rounded-lg border-green-200 dark:border-green-900">
                            <div className="flex items-center gap-2 mb-1">
                              <TrendingUp className="h-4 w-4 text-green-500" />
                              <span className="text-sm font-medium">Take Profit</span>
                            </div>
                            <p className="text-xl font-bold text-green-500">${selectedRec.takeProfit.toLocaleString()}</p>
                          </div>
                        )}
                      </div>

                      {/* Raciocínio */}
                      <div className="p-4 bg-muted rounded-lg">
                        <h4 className="font-semibold mb-2 text-sm">Análise e Raciocínio</h4>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedRec.reasoning}</p>
                      </div>

                      {/* Ações */}
                      <div className="flex gap-2">
                        <Button
                          onClick={() => updateRecommendationStatus(selectedRec.id, 'accepted')}
                          className="flex-1"
                          variant="default"
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Aceitar
                        </Button>
                        <Button
                          onClick={() => updateRecommendationStatus(selectedRec.id, 'rejected')}
                          className="flex-1"
                          variant="outline"
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Rejeitar
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </DialogContent>
            </Dialog>
          ))}
        </div>
      )}
    </div>
  )
}
