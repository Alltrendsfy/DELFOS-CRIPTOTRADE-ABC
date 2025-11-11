
'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Activity, DollarSign } from 'lucide-react';
import { formatCurrency, formatPercentage } from '@/lib/kraken/utils';

interface MarketData {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  lastPrice: string;
  change24h: number | null;
  volume24h: string;
  high24h: string;
  low24h: string;
}

export function MarketOverview() {
  const [marketData, setMarketData] = useState<MarketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMarketData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/market/ticker?limit=8');
      const data = await response.json();

      if (data.success) {
        setMarketData(data.data);
        setError(null);
      } else {
        setError(data.error || 'Failed to fetch market data');
      }
    } catch (err) {
      setError('Failed to connect to market data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketData();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchMarketData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading && marketData.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
            <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-muted rounded w-1/3"></div>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-6 bg-destructive/10 border-destructive/20">
        <p className="text-destructive">{error}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Market Overview</h3>
        <button
          onClick={fetchMarketData}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          disabled={loading}
        >
          {loading ? 'Updating...' : 'Refresh'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {marketData.map((asset) => {
          const isPositive = asset.change24h && asset.change24h >= 0;
          const price = parseFloat(asset.lastPrice);

          return (
            <Card
              key={asset.symbol}
              className="p-4 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-semibold text-sm">{asset.baseAsset}</p>
                  <p className="text-xs text-muted-foreground">
                    {asset.baseAsset}/{asset.quoteAsset}
                  </p>
                </div>
                {asset.change24h !== null && (
                  <div
                    className={`flex items-center text-xs px-2 py-1 rounded ${
                      isPositive
                        ? 'bg-green-500/10 text-green-500'
                        : 'bg-red-500/10 text-red-500'
                    }`}
                  >
                    {isPositive ? (
                      <TrendingUp className="w-3 h-3 mr-1" />
                    ) : (
                      <TrendingDown className="w-3 h-3 mr-1" />
                    )}
                    {formatPercentage(asset.change24h)}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-2xl font-bold">
                  {asset.quoteAsset === 'USD' ? '$' : ''}
                  {formatCurrency(price, price < 1 ? 6 : 2)}
                </p>

                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>H: {formatCurrency(parseFloat(asset.high24h), 2)}</span>
                  <span>L: {formatCurrency(parseFloat(asset.low24h), 2)}</span>
                </div>

                <div className="flex items-center text-xs text-muted-foreground pt-1">
                  <Activity className="w-3 h-3 mr-1" />
                  Vol: {formatCurrency(parseFloat(asset.volume24h), 0)}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
