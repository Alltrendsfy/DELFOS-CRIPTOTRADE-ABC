
"use client"

import { useSession, signOut } from "next-auth/react"
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  BarChart3, 
  TrendingUp, 
  Shield, 
  Zap, 
  Settings, 
  LogOut, 
  User,
  Globe,
  Moon,
  Sun,
  Activity,
  DollarSign,
  Target,
  AlertTriangle,
  Brain,
  ArrowRight
} from "lucide-react"
import Link from "next/link"
import { MarketOverview } from "@/components/market/market-overview"
import { BalanceCard } from "@/components/account/balance-card"

export function DashboardContent() {
  const { data: session, status } = useSession() || {}
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || status === "loading") {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-400"></div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    return null // Will be redirected by page component
  }

  const handleSignOut = () => {
    signOut({ callbackUrl: "/" })
  }

  const portfolioMetrics = [
    { title: "Capital Atual", value: "R$ 10.000,00", change: "+0%", icon: <DollarSign className="h-6 w-6 text-green-400" /> },
    { title: "PnL Diário", value: "+R$ 0,00", change: "+0%", icon: <TrendingUp className="h-6 w-6 text-green-400" /> },
    { title: "Ativos Ativos", value: "0/100", change: "Aguardando", icon: <Activity className="h-6 w-6 text-blue-400" /> },
    { title: "Risk Score", value: "Baixo", change: "Seguro", icon: <Shield className="h-6 w-6 text-green-400" /> },
  ]

  const campaignStatus = {
    status: "DRAFT",
    daysRemaining: 30,
    assetsSelected: 0,
    totalTrades: 0
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-yellow-400 bg-clip-text text-transparent">
                DELFOS
              </h1>
              <span className="text-slate-400">Dashboard</span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-slate-300">
                Olá, {session?.user?.name || session?.user?.email}
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSignOut}
                className="text-slate-400 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Message */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-lg p-6 border border-blue-500/20">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Bem-vindo à DELFOS! 🚀
                </h2>
                <p className="text-slate-300 mb-4">
                  Sua plataforma de trading inteligente está pronta. Em breve você poderá operar até 100 criptomoedas simultaneamente com nossa IA avançada.
                </p>
                <div className="flex items-center space-x-2 text-green-400">
                  <BarChart3 className="h-5 w-5" />
                  <span className="text-sm">Fase 6 - Reporting, Observability e Finalização Completa</span>
                </div>
              </div>
              <div className="text-blue-400">
                <Target className="h-12 w-12" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Campaign Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-8"
        >
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Activity className="h-5 w-5 mr-2 text-blue-400" />
                Status da Campanha
              </CardTitle>
              <CardDescription className="text-slate-400">
                Configuração inicial - Próximas fases incluirão trading automatizado
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-400">PREPARAÇÃO</div>
                  <div className="text-slate-400 text-sm">Status</div>
                </div>
                <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-white">30</div>
                  <div className="text-slate-400 text-sm">Dias Disponíveis</div>
                </div>
                <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-white">0/100</div>
                  <div className="text-slate-400 text-sm">Ativos Selecionados</div>
                </div>
                <div className="text-center p-4 bg-slate-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-white">0</div>
                  <div className="text-slate-400 text-sm">Trades Executados</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Account Balance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-8"
        >
          <BalanceCard />
        </motion.div>

        {/* Asset Selection Link */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mb-8"
        >
          <Link href="/dashboard/selection">
            <Card className="bg-gradient-to-r from-purple-600/20 to-blue-600/20 border-purple-500/30 hover:border-purple-500/50 transition-all cursor-pointer group">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <div className="flex items-center">
                    <Target className="h-5 w-5 mr-2 text-purple-400" />
                    Motor de Seleção de Ativos
                  </div>
                  <ArrowRight className="h-5 w-5 text-purple-400 group-hover:translate-x-1 transition-transform" />
                </CardTitle>
                <CardDescription className="text-slate-300">
                  Sistema quantitativo que identifica os 100 melhores ativos para day trading baseado em liquidez, volatilidade e momentum
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center text-purple-300">
                    <Brain className="h-4 w-4 mr-1" />
                    <span>Algoritmo IA</span>
                  </div>
                  <div className="flex items-center text-blue-300">
                    <Target className="h-4 w-4 mr-1" />
                    <span>10 Clusters</span>
                  </div>
                  <div className="flex items-center text-green-300">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    <span>Score Multi-Fator</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        {/* Execution Engine Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mb-8"
        >
          <Link href="/dashboard/execution">
            <Card className="bg-gradient-to-r from-green-600/20 to-blue-600/20 border-green-500/30 hover:border-green-500/50 transition-all cursor-pointer group">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <div className="flex items-center">
                    <Zap className="h-5 w-5 mr-2 text-green-400" />
                    Motor de Execução
                  </div>
                  <ArrowRight className="h-5 w-5 text-green-400 group-hover:translate-x-1 transition-transform" />
                </CardTitle>
                <CardDescription className="text-slate-300">
                  Sistema automatizado de execução com ordens OCO, stop-loss (-3%) e take-profit (+6%)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center text-green-300">
                    <Shield className="h-4 w-4 mr-1" />
                    <span>Proteção Automática</span>
                  </div>
                  <div className="flex items-center text-blue-300">
                    <Zap className="h-4 w-4 mr-1" />
                    <span>Execução Rápida</span>
                  </div>
                  <div className="flex items-center text-yellow-300">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    <span>OCO Orders</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        {/* AI Assistant Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="mb-8"
        >
          <Link href="/dashboard/ai">
            <Card className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-blue-500/30 hover:border-blue-500/50 transition-all cursor-pointer group">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <div className="flex items-center">
                    <Brain className="h-5 w-5 mr-2 text-blue-400" />
                    Assistente de IA DELFOS
                  </div>
                  <ArrowRight className="h-5 w-5 text-blue-400 group-hover:translate-x-1 transition-transform" />
                </CardTitle>
                <CardDescription className="text-slate-300">
                  Análises inteligentes de mercado, recomendações personalizadas e chat com IA especializada em trading
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center text-blue-300">
                    <Brain className="h-4 w-4 mr-1" />
                    <span>Análise IA</span>
                  </div>
                  <div className="flex items-center text-purple-300">
                    <Target className="h-4 w-4 mr-1" />
                    <span>Recomendações</span>
                  </div>
                  <div className="flex items-center text-green-300">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    <span>Insights Tempo Real</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        {/* Reports & Performance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-8"
        >
          <Link href="/dashboard/reports">
            <Card className="bg-gradient-to-r from-orange-600/20 to-red-600/20 border-orange-500/30 hover:border-orange-500/50 transition-all cursor-pointer group">
              <CardHeader>
                <CardTitle className="text-white flex items-center justify-between">
                  <div className="flex items-center">
                    <BarChart3 className="h-5 w-5 mr-2 text-orange-400" />
                    Relatórios & Performance
                  </div>
                  <ArrowRight className="h-5 w-5 text-orange-400 group-hover:translate-x-1 transition-transform" />
                </CardTitle>
                <CardDescription className="text-slate-300">
                  Métricas detalhadas, relatórios automáticos diários/semanais/mensais e envio via WhatsApp
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="flex items-center text-orange-300">
                    <BarChart3 className="h-4 w-4 mr-1" />
                    <span>Dashboards</span>
                  </div>
                  <div className="flex items-center text-red-300">
                    <Activity className="h-4 w-4 mr-1" />
                    <span>Métricas Tempo Real</span>
                  </div>
                  <div className="flex items-center text-yellow-300">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    <span>WhatsApp Integration</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        {/* Market Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-8"
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-white">Market Overview</h3>
            <Link href="/dashboard/market">
              <Button variant="ghost" size="sm" className="text-blue-400 hover:text-blue-300">
                View All Markets
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
          <MarketOverview />
        </motion.div>

        {/* Next Steps */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Zap className="h-5 w-5 mr-2 text-yellow-400" />
                Próximas Etapas do Desenvolvimento
              </CardTitle>
              <CardDescription className="text-slate-400">
                Roadmap das próximas funcionalidades da plataforma DELFOS
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 font-medium">✓ Fase 1 - Fundação e Autenticação (Completa)</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 font-medium">✓ Fase 2 - Integração Kraken API (Completa)</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 font-medium">✓ Fase 3 - Seleção de Ativos e IA (Completa)</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 font-medium">✓ Fase 4 - Execução Automatizada (Completa)</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 font-medium">✓ Fase 5 - Assistente de IA e Automação Inteligente (Completa)</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-green-400 font-medium">✓ Fase 6 - Reporting, Observability e Finalização (Completa)</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
