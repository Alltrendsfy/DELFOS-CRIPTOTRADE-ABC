
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { TrendingUp, TrendingDown, X, RefreshCw } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface Position {
  id: string;
  symbol: string;
  side: string;
  entryPrice: number;
  quantity: number;
  stopLoss: number | null;
  takeProfit: number | null;
  currentPrice: number | null;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  status: string;
  openedAt: string;
}

export function PositionsMonitor() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPositions = async () => {
    try {
      const response = await fetch('/api/execution/positions?status=open');
      const data = await response.json();

      if (data.success) {
        setPositions(data.positions);
      } else {
        toast.error('Failed to fetch positions');
      }
    } catch (error) {
      toast.error('Error fetching positions');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleClosePosition = async (positionId: string) => {
    try {
      const response = await fetch('/api/execution/positions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          positionId,
          action: 'close',
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Position closed successfully');
        fetchPositions();
      } else {
        toast.error(data.error || 'Failed to close position');
      }
    } catch (error) {
      toast.error('Error closing position');
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchPositions();
  };

  useEffect(() => {
    fetchPositions();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchPositions, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatPercent = (value: number) => {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Open Positions</CardTitle>
          <CardDescription>Your active trading positions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Open Positions</CardTitle>
            <CardDescription>
              {positions.length} active position{positions.length !== 1 ? 's' : ''}
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {positions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No open positions</p>
            <p className="text-sm mt-1">Place an order to start trading</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Side</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Entry</TableHead>
                  <TableHead className="text-right">Current</TableHead>
                  <TableHead className="text-right">P&L</TableHead>
                  <TableHead className="text-right">SL/TP</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {positions.map((position) => (
                  <TableRow key={position.id}>
                    <TableCell className="font-medium">{position.symbol}</TableCell>
                    <TableCell>
                      <Badge
                        variant={position.side === 'buy' ? 'default' : 'destructive'}
                        className={position.side === 'buy' ? 'bg-green-600' : 'bg-red-600'}
                      >
                        {position.side === 'buy' ? (
                          <TrendingUp className="w-3 h-3 mr-1" />
                        ) : (
                          <TrendingDown className="w-3 h-3 mr-1" />
                        )}
                        {position.side.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{position.quantity.toFixed(8)}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(position.entryPrice)}
                    </TableCell>
                    <TableCell className="text-right">
                      {position.currentPrice
                        ? formatCurrency(position.currentPrice)
                        : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div
                        className={
                          position.unrealizedPnL >= 0
                            ? 'text-green-600 font-semibold'
                            : 'text-red-600 font-semibold'
                        }
                      >
                        {formatCurrency(position.unrealizedPnL)}
                        <div className="text-xs">
                          {formatPercent(position.unrealizedPnLPercent)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="text-xs space-y-1">
                        {position.stopLoss && (
                          <div className="text-red-600">
                            SL: {formatCurrency(position.stopLoss)}
                          </div>
                        )}
                        {position.takeProfit && (
                          <div className="text-green-600">
                            TP: {formatCurrency(position.takeProfit)}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleClosePosition(position.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Summary */}
        {positions.length > 0 && (
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Total Positions</p>
                <p className="text-2xl font-bold">{positions.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total P&L</p>
                <p
                  className={`text-2xl font-bold ${
                    positions.reduce((sum, p) => sum + p.unrealizedPnL, 0) >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {formatCurrency(
                    positions.reduce((sum, p) => sum + p.unrealizedPnL, 0)
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Return</p>
                <p
                  className={`text-2xl font-bold ${
                    positions.reduce((sum, p) => sum + p.unrealizedPnLPercent, 0) /
                      positions.length >=
                    0
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {formatPercent(
                    positions.reduce((sum, p) => sum + p.unrealizedPnLPercent, 0) /
                      positions.length
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
