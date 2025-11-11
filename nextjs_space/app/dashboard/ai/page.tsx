
'use client'

/**
 * AI Assistant Dashboard Page
 * Página principal do assistente de IA DELFOS
 */

import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AIChat } from '@/components/ai/ai-chat'
import { MarketInsights } from '@/components/ai/market-insights'
import { RecommendationsPanel } from '@/components/ai/recommendations-panel'
import { MessageSquare, Brain, Target, Loader2 } from 'lucide-react'

export default function AIAssistantPage() {
  const { data: session, status } = useSession() || {}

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

      <Tabs defaultValue="chat" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="chat" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Chat
          </TabsTrigger>
          <TabsTrigger value="insights" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Insights
          </TabsTrigger>
          <TabsTrigger value="recommendations" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Recomendações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chat">
          <AIChat />
        </TabsContent>

        <TabsContent value="insights">
          <MarketInsights />
        </TabsContent>

        <TabsContent value="recommendations">
          <RecommendationsPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}
