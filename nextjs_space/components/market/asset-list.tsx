
'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TrendingUp, TrendingDown, Search } from 'lucide-react';
import { formatCurrency, formatPercentage } from '@/lib/kraken/utils';

interface Asset {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  lastPrice: string;
  change24h: number | null;
  volume24h: string;
  rank?: number;
}

export function AssetList({ limit = 50 }: { limit?: number }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/market/top100?limit=${limit}`);
        const data = await response.json();

        if (data.success) {
          setAssets(data.data);
          setFilteredAssets(data.data);
        }
      } catch (err) {
        console.error('Error fetching assets:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, [limit]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredAssets(assets);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = assets.filter(
      (asset) =>
        asset.baseAsset.toLowerCase().includes(query) ||
        asset.symbol.toLowerCase().includes(query)
    );
    setFilteredAssets(filtered);
  }, [searchQuery, assets]);

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-muted rounded"></div>
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded"></div>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">
            Top {limit} Cryptocurrencies
          </h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search assets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Rank</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">24h Change</TableHead>
                <TableHead className="text-right">24h Volume</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAssets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No assets found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAssets.map((asset) => {
                  const isPositive = asset.change24h && asset.change24h >= 0;
                  const price = parseFloat(asset.lastPrice);

                  return (
                    <TableRow key={asset.symbol} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium">
                        #{asset.rank || '-'}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-semibold">{asset.baseAsset}</p>
                          <p className="text-xs text-muted-foreground">
                            {asset.baseAsset}/{asset.quoteAsset}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {asset.quoteAsset === 'USD' ? '$' : ''}
                        {formatCurrency(price, price < 1 ? 6 : 2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {asset.change24h !== null ? (
                          <div
                            className={`inline-flex items-center ${
                              isPositive ? 'text-green-500' : 'text-red-500'
                            }`}
                          >
                            {isPositive ? (
                              <TrendingUp className="w-4 h-4 mr-1" />
                            ) : (
                              <TrendingDown className="w-4 h-4 mr-1" />
                            )}
                            {formatPercentage(asset.change24h)}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(parseFloat(asset.volume24h), 0)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {filteredAssets.length < assets.length && (
          <p className="text-sm text-muted-foreground text-center">
            Showing {filteredAssets.length} of {assets.length} assets
          </p>
        )}
      </div>
    </Card>
  );
}
