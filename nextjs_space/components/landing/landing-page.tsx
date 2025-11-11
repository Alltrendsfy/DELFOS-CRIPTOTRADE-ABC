
"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { 
  TrendingUp, 
  Shield, 
  Zap, 
  Brain, 
  Globe, 
  BarChart3, 
  ArrowRight,
  CheckCircle,
  Activity,
  Target,
  Clock,
  DollarSign
} from "lucide-react"

export function LandingPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  const features = [
    {
      icon: <Brain className="h-8 w-8 text-blue-400" />,
      title: "IA Avançada",
      description: "Assistente inteligente que explica cada decisão e monitora seus riscos 24/7"
    },
    {
      icon: <TrendingUp className="h-8 w-8 text-green-400" />,
      title: "100 Criptomoedas",
      description: "Opere até 100 pares simultaneamente com seleção algorítmica inteligente"
    },
    {
      icon: <Shield className="h-8 w-8 text-yellow-400" />,
      title: "Gestão de Risco",
      description: "Sistema de 3 camadas com circuit breakers e stops automáticos"
    },
    {
      icon: <Zap className="h-8 w-8 text-purple-400" />,
      title: "Automação Completa",
      description: "Execução automatizada 24/7 com OCO e trailing stops"
    }
  ]

  const metrics = [
    { label: "Ativos Operados", value: "100", icon: <BarChart3 className="h-6 w-6" /> },
    { label: "Operações/Dia", value: "24/7", icon: <Clock className="h-6 w-6" /> },
    { label: "Alvo de Lucro", value: "0.3-1.2%", icon: <Target className="h-6 w-6" /> },
    { label: "Drawdown Máx.", value: "<10%", icon: <DollarSign className="h-6 w-6" /> },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-slate-900/80 backdrop-blur-md border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-yellow-400 bg-clip-text text-transparent">
                DELFOS
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/auth/login">
                <Button variant="ghost" className="text-slate-300 hover:text-white">
                  Entrar
                </Button>
              </Link>
              <Link href="/auth/register">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Começar Agora
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
              Trading Automatizado com{" "}
              <span className="bg-gradient-to-r from-blue-400 to-yellow-400 bg-clip-text text-transparent">
                Inteligência Artificial
              </span>
            </h1>
            <p className="text-xl text-slate-300 mb-8 max-w-3xl mx-auto">
              Opere até 100 criptomoedas simultaneamente com nossa IA avançada. 
              Lucros pequenos e frequentes com gestão de risco profissional.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 px-8 py-4 text-lg">
                  Iniciar Campanha de 30 Dias
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="outline" 
                className="border-slate-600 text-slate-300 hover:text-white px-8 py-4 text-lg"
                onClick={() => {
                  // Scroll to features section
                  document.getElementById('features-section')?.scrollIntoView({ 
                    behavior: 'smooth' 
                  })
                }}
              >
                Ver Demonstração
                <Activity className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Metrics Section */}
      <section className="py-20 px-4 bg-slate-800/50">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {metrics.map((metric, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="flex justify-center mb-4 text-blue-400">
                  {metric.icon}
                </div>
                <div className="text-3xl font-bold text-white mb-2">{metric.value}</div>
                <div className="text-slate-400">{metric.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features-section" className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">
              Tecnologia de Ponta para Trading Profissional
            </h2>
            <p className="text-xl text-slate-300 max-w-2xl mx-auto">
              Nossa plataforma combina algoritmos avançados com IA para maximizar lucros e minimizar riscos
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card className="bg-slate-800/50 border-slate-700 hover:bg-slate-800/70 transition-colors h-full">
                  <CardHeader>
                    <div className="mb-4">{feature.icon}</div>
                    <CardTitle className="text-white">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-slate-300">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-20 px-4 bg-slate-800/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">Como Funciona</h2>
            <p className="text-xl text-slate-300">Em 3 simples passos</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "1",
                title: "Configure sua Conta",
                description: "Defina seu perfil de risco e capital inicial"
              },
              {
                step: "2", 
                title: "IA Seleciona Ativos",
                description: "Nosso algoritmo escolhe as 100 melhores criptomoedas"
              },
              {
                step: "3",
                title: "Trading Automático",
                description: "Sistema opera 24/7 com monitoramento de IA"
              }
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                className="text-center"
              >
                <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {step.step}
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">{step.title}</h3>
                <p className="text-slate-300">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl font-bold text-white mb-4">
              Pronto para Começar sua Jornada de Trading?
            </h2>
            <p className="text-xl text-slate-300 mb-8">
              Junte-se à próxima geração de traders que utilizam IA para maximizar resultados
            </p>
            <Link href="/auth/register">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 px-12 py-4 text-lg">
                Criar Conta Gratuita
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-700 py-12 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-yellow-400 bg-clip-text text-transparent mb-4">
            DELFOS
          </h3>
          <p className="text-slate-400 mb-4">
            Plataforma de Trading Inteligente com IA
          </p>
          <div className="text-slate-500 text-sm">
            © 2024 DELFOS. Todos os direitos reservados.
          </div>
        </div>
      </footer>
    </div>
  )
}
