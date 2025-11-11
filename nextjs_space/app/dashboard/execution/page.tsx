
import { Metadata } from 'next';
import { TradingPanel } from '@/components/execution/trading-panel';
import { PositionsMonitor } from '@/components/execution/positions-monitor';
import { OrdersHistory } from '@/components/execution/orders-history';

export const metadata: Metadata = {
  title: 'Execution | DELFOS',
  description: 'Execute trades and manage positions',
};

export default function ExecutionPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Execution Engine</h1>
        <p className="text-muted-foreground mt-2">
          Place orders, monitor positions, and manage your trading activity
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trading Panel - Sidebar */}
        <div className="lg:col-span-1">
          <TradingPanel />
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <PositionsMonitor />
          <OrdersHistory />
        </div>
      </div>
    </div>
  );
}
