
'use client'

/**
 * AI Assistant Dashboard Page
 * Página principal do assistente de IA DELFOS
 */

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AIChat } from '@/components/ai/ai-chat'
import { MarketInsights } from '@/components/ai/market-insights'
import { RecommendationsPanel } from '@/components/ai/recommendations-panel'
import { MessageSquare, Brain, Target, Loader2 } from 'lucide-react'

export default function AIAssistantPage() {
  const { data: session, status } = useSession() || {}
  const [activeTab, setActiveTab] = useState<'chat' | 'insights' | 'recommendations'>('chat')

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!session) {
    redirect('/auth/login')
    return null
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">🤖 Assistente de IA DELFOS</h1>
        <p className="text-muted-foreground">
          Análises inteligentes, recomendações personalizadas e suporte em tempo real
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 mb-6 border-b">
        <Button
          variant={activeTab === 'chat' ? 'default' : 'ghost'}
          className="flex items-center gap-2"
          onClick={() => setActiveTab('chat')}
        >
          <MessageSquare className="h-4 w-4" />
          Chat
        </Button>
        <Button
          variant={activeTab === 'insights' ? 'default' : 'ghost'}
          className="flex items-center gap-2"
          onClick={() => setActiveTab('insights')}
        >
          <Brain className="h-4 w-4" />
          Insights
        </Button>
        <Button
          variant={activeTab === 'recommendations' ? 'default' : 'ghost'}
          className="flex items-center gap-2"
          onClick={() => setActiveTab('recommendations')}
        >
          <Target className="h-4 w-4" />
          Recomendações
        </Button>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'chat' && <AIChat />}
        {activeTab === 'insights' && <MarketInsights />}
        {activeTab === 'recommendations' && <RecommendationsPanel />}
      </div>
    </div>
  )
}
