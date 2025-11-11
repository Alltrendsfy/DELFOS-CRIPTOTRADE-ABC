
/**
 * Stripe Payment Configuration
 * 
 * Este módulo configura a integração com Stripe para processar pagamentos internacionais.
 * Para usar:
 * 1. Obtenha suas chaves API em: https://dashboard.stripe.com/apikeys
 * 2. Configure as variáveis de ambiente:
 *    - NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (chave pública, pode ser exposta)
 *    - STRIPE_SECRET_KEY (chave secreta, NUNCA exponha no client)
 */

export const stripeConfig = {
  publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
  secretKey: process.env.STRIPE_SECRET_KEY || '',
  currency: 'USD',
  
  plans: {
    basic: {
      id: 'plan_basic',
      name: 'Basic',
      price: 29.99,
      interval: 'month',
      features: [
        'Até 20 ativos simultâneos',
        'Relatórios semanais',
        'IA básica',
        'Suporte por email',
      ],
    },
    pro: {
      id: 'plan_pro',
      name: 'Pro',
      price: 99.99,
      interval: 'month',
      features: [
        'Até 100 ativos simultâneos',
        'Relatórios diários automáticos',
        'IA avançada com recomendações',
        'Alertas WhatsApp',
        'Suporte prioritário',
      ],
    },
    enterprise: {
      id: 'plan_enterprise',
      name: 'Enterprise',
      price: 299.99,
      interval: 'month',
      features: [
        'Ativos ilimitados',
        'Relatórios em tempo real',
        'IA personalizada',
        'Alertas multi-canal',
        'API dedicada',
        'Suporte 24/7',
      ],
    },
  },
};

export function isStripeConfigured(): boolean {
  return !!(stripeConfig.publishableKey && stripeConfig.secretKey);
}
