
import { Metadata } from 'next';
import { MarketOverview } from '@/components/market/market-overview';
import { AssetList } from '@/components/market/asset-list';

export const metadata: Metadata = {
  title: 'Market - DELFOS Platform',
  description: 'Cryptocurrency market data and analytics',
};

export default function MarketPage() {
  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Cryptocurrency Market</h1>
        <p className="text-muted-foreground">
          Real-time market data powered by Kraken API
        </p>
      </div>

      <MarketOverview />

      <AssetList limit={100} />
    </div>
  );
}
