
'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, RefreshCw, TrendingUp, DollarSign } from 'lucide-react';
import { formatCurrency } from '@/lib/kraken/utils';

interface Balance {
  asset: string;
  balance: string;
  available: string;
}

interface BalanceData {
  balances: Balance[];
  totalUSD: number;
  equity: number;
  unrealizedPnL: number;
}

export function BalanceCard() {
  const [balanceData, setBalanceData] = useState<BalanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBalance = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/account/balance');
      const data = await response.json();

      if (data.success) {
        setBalanceData(data.data);
        setError(null);
      } else {
        // Don't show error if it's just credentials not configured
        if (data.message && data.message.includes('credentials')) {
          setError(null); // Hide error for missing credentials
        } else {
          setError(data.error || 'Failed to fetch balance');
        }
      }
    } catch (err) {
      // Silent fail - credentials may not be configured yet
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBalance();
  }, []);

  if (loading && !balanceData) {
    return (
      <Card className="p-6 animate-pulse">
        <div className="space-y-4">
          <div className="h-6 bg-muted rounded w-1/2"></div>
          <div className="h-12 bg-muted rounded"></div>
          <div className="h-4 bg-muted rounded w-3/4"></div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6 bg-destructive/10 border-destructive/20">
        <div className="flex flex-col items-center justify-center py-4">
          <Wallet className="w-12 h-12 text-destructive/50 mb-2" />
          <p className="text-destructive text-center">{error}</p>
          <Button onClick={fetchBalance} variant="outline" size="sm" className="mt-4">
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  if (!balanceData) {
    // No data but no error - likely credentials not configured
    return (
      <Card className="p-6 bg-muted/50 border-muted">
        <div className="flex flex-col items-center justify-center py-4">
          <Wallet className="w-12 h-12 text-muted-foreground/50 mb-2" />
          <p className="text-muted-foreground text-center text-sm">
            Kraken account not connected
          </p>
          <p className="text-xs text-muted-foreground/70 text-center mt-1">
            Configure API credentials to view your balance
          </p>
        </div>
      </Card>
    );
  }

  const pnlPositive = balanceData.unrealizedPnL >= 0;
  const significantBalances = balanceData.balances.filter(
    (b) => parseFloat(b.balance) > 0.001
  );

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold flex items-center">
              <Wallet className="w-5 h-5 mr-2" />
              Account Balance
            </h3>
            <p className="text-sm text-muted-foreground">Kraken Account</p>
          </div>
          <Button
            onClick={fetchBalance}
            variant="ghost"
            size="sm"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <span className="text-sm text-muted-foreground">Total Balance</span>
            <span className="text-3xl font-bold">
              ${formatCurrency(balanceData.totalUSD, 2)}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Equity</span>
            <span className="font-medium">
              ${formatCurrency(balanceData.equity, 2)}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Unrealized P&L</span>
            <span
              className={`font-medium flex items-center ${
                pnlPositive ? 'text-green-500' : 'text-red-500'
              }`}
            >
              {pnlPositive && <TrendingUp className="w-3 h-3 mr-1" />}
              ${formatCurrency(Math.abs(balanceData.unrealizedPnL), 2)}
            </span>
          </div>
        </div>

        {significantBalances.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium mb-2">Asset Breakdown</h4>
            <div className="space-y-2">
              {significantBalances.map((balance) => (
                <div
                  key={balance.asset}
                  className="flex justify-between items-center text-sm"
                >
                  <span className="text-muted-foreground">{balance.asset}</span>
                  <span className="font-mono">
                    {parseFloat(balance.balance).toFixed(8)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
