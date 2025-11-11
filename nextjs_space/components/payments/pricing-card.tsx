
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Zap } from 'lucide-react';

interface Plan {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: string[];
}

interface PricingCardProps {
  plan: Plan;
  currency: string;
  recommended?: boolean;
  onSelect: (planId: string) => void;
}

export default function PricingCard({ plan, currency, recommended, onSelect }: PricingCardProps) {
  const currencySymbol = currency === 'USD' ? '$' : 'R$';

  return (
    <Card className={`relative ${recommended ? 'border-2 border-primary shadow-lg' : ''}`}>
      {recommended && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-gradient-to-r from-purple-500 to-pink-500">
            <Zap className="h-3 w-3 mr-1" />
            Recomendado
          </Badge>
        </div>
      )}

      <CardHeader>
        <CardTitle className="text-2xl">{plan.name}</CardTitle>
        <CardDescription>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-4xl font-bold text-foreground">
              {currencySymbol}{plan.price.toFixed(2)}
            </span>
            <span className="text-muted-foreground">/{plan.interval}</span>
          </div>
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Button
          className="w-full mb-6"
          variant={recommended ? 'default' : 'outline'}
          onClick={() => onSelect(plan.id)}
        >
          Selecionar Plano
        </Button>

        <div className="space-y-3">
          {plan.features.map((feature, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center mt-0.5">
                <Check className="h-3 w-3 text-green-500" />
              </div>
              <span className="text-sm text-muted-foreground">{feature}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
