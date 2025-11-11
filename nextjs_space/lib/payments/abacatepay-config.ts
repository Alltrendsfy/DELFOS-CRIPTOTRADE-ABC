
/**
 * Abacate Pay Configuration
 * 
 * Este módulo configura a integração com Abacate Pay para processar pagamentos brasileiros.
 * Para usar:
 * 1. Crie uma conta em: https://abacatepay.com
 * 2. Configure as variáveis de ambiente:
 *    - ABACATEPAY_API_TOKEN
 */

export const abacatePayConfig = {
  apiToken: process.env.ABACATEPAY_API_TOKEN || '',
  apiUrl: 'https://api.abacatepay.com/v1',
  currency: 'BRL',
  
  plans: {
    basic: {
      id: 'plan_basic_brl',
      name: 'Básico',
      price: 149.99,
      interval: 'month',
      features: [
        'Até 20 ativos simultâneos',
        'Relatórios semanais',
        'IA básica',
        'Suporte por email',
      ],
    },
    pro: {
      id: 'plan_pro_brl',
      name: 'Profissional',
      price: 499.99,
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
      id: 'plan_enterprise_brl',
      name: 'Empresarial',
      price: 1499.99,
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

export function isAbacatePayConfigured(): boolean {
  return !!abacatePayConfig.apiToken;
}
