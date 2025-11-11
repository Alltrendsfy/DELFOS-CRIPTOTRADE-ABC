
import { NextRequest, NextResponse } from 'next/server';
import { stripeConfig, isStripeConfigured } from '@/lib/payments/stripe-config';
import { abacatePayConfig, isAbacatePayConfigured } from '@/lib/payments/abacatepay-config';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const provider = searchParams.get('provider') || 'stripe';

    if (provider === 'stripe') {
      return NextResponse.json({
        provider: 'stripe',
        configured: isStripeConfigured(),
        plans: Object.values(stripeConfig.plans),
        currency: stripeConfig.currency,
      });
    } else if (provider === 'abacatepay') {
      return NextResponse.json({
        provider: 'abacatepay',
        configured: isAbacatePayConfigured(),
        plans: Object.values(abacatePayConfig.plans),
        currency: abacatePayConfig.currency,
      });
    } else {
      return NextResponse.json(
        { error: 'Provider inválido' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('[Payments API] Error fetching plans:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar planos', details: error.message },
      { status: 500 }
    );
  }
}
