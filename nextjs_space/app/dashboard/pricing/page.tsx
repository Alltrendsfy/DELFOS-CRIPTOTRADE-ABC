
'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PricingCard from '@/components/payments/pricing-card';
import { AlertCircle, Loader2, Globe, MapPin } from 'lucide-react';
import { toast } from 'sonner';

interface Plan {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: string[];
}

interface PlansData {
  provider: string;
  configured: boolean;
  plans: Plan[];
  currency: string;
}

export default function PricingPage() {
  const { data: session, status } = useSession() || {};
  const [stripePlans, setStripePlans] = useState<PlansData | null>(null);
  const [abacatePlans, setAbacatePlans] = useState<PlansData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlans();
  }, []);

  async function loadPlans() {
    try {
      setLoading(true);

      // Load Stripe plans
      const stripeResponse = await fetch('/api/payments/plans?provider=stripe');
      const stripeData = await stripeResponse.json();
      setStripePlans(stripeData);

      // Load Abacate Pay plans
      const abacateResponse = await fetch('/api/payments/plans?provider=abacatepay');
      const abacateData = await abacateResponse.json();
      setAbacatePlans(abacateData);
    } catch (error) {
      console.error('Error loading plans:', error);
      toast.error('Erro ao carregar planos');
    } finally {
      setLoading(false);
    }
  }

  function handleSelectPlan(planId: string) {
    toast.info('Funcionalidade de pagamento será implementada em breve!', {
      description: `Plano selecionado: ${planId}`,
    });
  }

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session) {
    redirect('/auth/login');
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Escolha Seu Plano</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Selecione o plano ideal para suas necessidades de trading. Todos os planos incluem acesso à
          plataforma DELFOS com IA avançada.
        </p>
      </div>

      {/* Configuration Warning */}
      {(!stripePlans?.configured && !abacatePlans?.configured) && (
        <Card className="mb-8 border-amber-500/50 bg-amber-500/10">
          <CardContent className="flex items-start gap-3 p-6">
            <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-amber-500 mb-1">Configuração Pendente</p>
              <p className="text-sm text-muted-foreground">
                As integrações de pagamento ainda não foram configuradas. Entre em contato com o
                administrador para configurar Stripe e/ou Abacate Pay.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pricing Tabs */}
      <Tabs defaultValue="stripe" className="space-y-8">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
          <TabsTrigger value="stripe" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Internacional (USD)
          </TabsTrigger>
          <TabsTrigger value="abacatepay" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Brasil (BRL)
          </TabsTrigger>
        </TabsList>

        {/* Stripe Plans */}
        <TabsContent value="stripe" className="space-y-4">
          {!stripePlans?.configured ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-2">Stripe não configurado</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  Configure suas credenciais do Stripe nas variáveis de ambiente para habilitar
                  pagamentos internacionais.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {stripePlans.plans.map((plan, index) => (
                <PricingCard
                  key={plan.id}
                  plan={plan}
                  currency={stripePlans.currency}
                  recommended={index === 1}
                  onSelect={handleSelectPlan}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Abacate Pay Plans */}
        <TabsContent value="abacatepay" className="space-y-4">
          {!abacatePlans?.configured ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-2">Abacate Pay não configurado</p>
                <p className="text-sm text-muted-foreground max-w-md">
                  Configure suas credenciais do Abacate Pay nas variáveis de ambiente para habilitar
                  pagamentos no Brasil.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-3">
              {abacatePlans.plans.map((plan, index) => (
                <PricingCard
                  key={plan.id}
                  plan={plan}
                  currency={abacatePlans.currency}
                  recommended={index === 1}
                  onSelect={handleSelectPlan}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* FAQ or Additional Info */}
      <div className="mt-16 text-center">
        <h3 className="text-2xl font-bold mb-4">Tem dúvidas?</h3>
        <p className="text-muted-foreground mb-6">
          Entre em contato com nossa equipe de suporte para mais informações sobre os planos.
        </p>
        <Button variant="outline">Falar com Suporte</Button>
      </div>
    </div>
  );
}
