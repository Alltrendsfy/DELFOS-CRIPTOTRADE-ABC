
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';

interface Order {
  id: string;
  symbol: string;
  type: string;
  side: string;
  quantity: number;
  price: number | null;
  status: string;
  createdAt: string;
  isOCO: boolean;
  ocoGroupId: string | null;
}

export function OrdersHistory() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await fetch('/api/execution/orders?limit=20');
        const data = await response.json();

        if (data.success) {
          setOrders(data.orders);
        } else {
          toast.error('Failed to fetch orders');
        }
      } catch (error) {
        toast.error('Error fetching orders');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: any; className: string }> = {
      pending: { variant: 'secondary', className: 'bg-gray-500' },
      open: { variant: 'default', className: 'bg-blue-600' },
      filled: { variant: 'default', className: 'bg-green-600' },
      cancelled: { variant: 'destructive', className: 'bg-yellow-600' },
      failed: { variant: 'destructive', className: 'bg-red-600' },
    };

    const config = variants[status] || variants.pending;

    return (
      <Badge variant={config.variant} className={config.className}>
        {status.toUpperCase()}
      </Badge>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Orders History</CardTitle>
          <CardDescription>Recent orders</CardDescription>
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
        <CardTitle>Orders History</CardTitle>
        <CardDescription>Your recent orders (last 20)</CardDescription>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No orders yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Side</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>OCO</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="text-sm">
                      {new Date(order.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-medium">{order.symbol}</TableCell>
                    <TableCell className="capitalize">{order.type}</TableCell>
                    <TableCell>
                      <Badge
                        variant={order.side === 'buy' ? 'default' : 'destructive'}
                        className={order.side === 'buy' ? 'bg-green-600' : 'bg-red-600'}
                      >
                        {order.side.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{order.quantity.toFixed(8)}</TableCell>
                    <TableCell className="text-right">
                      {order.price
                        ? new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          }).format(order.price)
                        : 'Market'}
                    </TableCell>
                    <TableCell>{getStatusBadge(order.status)}</TableCell>
                    <TableCell>
                      {order.isOCO ? (
                        <Badge variant="outline" className="text-xs">
                          OCO
                        </Badge>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
