
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { toast } from 'sonner';
import { TrendingUp, TrendingDown, Zap, Shield } from 'lucide-react';

interface TradingPanelProps {
  defaultPair?: string;
}

export function TradingPanel({ defaultPair = 'BTCUSD' }: TradingPanelProps) {
  const [loading, setLoading] = useState(false);
  const [orderType, setOrderType] = useState<'simple' | 'oco'>('simple');
  
  // Simple order state
  const [simplePair, setSimplePair] = useState(defaultPair);
  const [simpleSide, setSimpleSide] = useState<'buy' | 'sell'>('buy');
  const [simpleType, setSimpleType] = useState('market');
  const [simpleVolume, setSimpleVolume] = useState('0.001');
  const [simplePrice, setSimplePrice] = useState('');

  // OCO order state - Initialize with example values
  const [ocoPair, setOcoPair] = useState(defaultPair);
  const [ocoSide, setOcoSide] = useState<'buy' | 'sell'>('buy');
  const [ocoVolume, setOcoVolume] = useState('0.001');
  const [ocoEntryPrice, setOcoEntryPrice] = useState('50000');
  const [ocoStopLoss, setOcoStopLoss] = useState('48500');
  const [ocoTakeProfit, setOcoTakeProfit] = useState('53000');

  const handleSimpleOrder = async (side: 'buy' | 'sell') => {
    if (!simpleVolume || parseFloat(simpleVolume) <= 0) {
      toast.error('Invalid volume');
      return;
    }

    if (simpleType === 'limit' && (!simplePrice || parseFloat(simplePrice) <= 0)) {
      toast.error('Price required for limit orders');
      return;
    }

    setLoading(true);
    setSimpleSide(side);

    try {
      const response = await fetch('/api/execution/place-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pair: simplePair,
          side: side,
          orderType: simpleType,
          volume: simpleVolume,
          price: simpleType === 'limit' ? simplePrice : undefined,
          validate: false,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Order placed successfully!');
        // Reset form to default values
        setSimpleVolume('0.001');
        setSimplePrice('');
      } else {
        // Provide more specific error messages
        const errorMsg = data.details || data.error || 'Failed to place order';
        
        if (errorMsg.includes('Insufficient funds') || errorMsg.includes('EOrder:Insufficient funds')) {
          toast.error('❌ Insufficient funds in Kraken account. Please deposit funds or use validate mode for testing.');
        } else if (errorMsg.includes('Invalid key') || errorMsg.includes('Permission denied')) {
          toast.error('❌ Kraken API authentication error. Check your API keys.');
        } else {
          toast.error(`❌ ${errorMsg}`);
        }
      }
    } catch (error: any) {
      console.error('Error placing order:', error);
      toast.error(error.message || 'Error placing order');
    } finally {
      setLoading(false);
    }
  };

  const handleOCOOrder = async (side: 'buy' | 'sell') => {
    if (!ocoVolume || !ocoEntryPrice || !ocoStopLoss || !ocoTakeProfit) {
      toast.error('All fields are required for OCO orders');
      return;
    }

    const entry = parseFloat(ocoEntryPrice);
    const sl = parseFloat(ocoStopLoss);
    const tp = parseFloat(ocoTakeProfit);

    // Validate price levels
    if (side === 'buy') {
      if (sl >= entry) {
        toast.error('Stop loss must be below entry price for buy orders');
        return;
      }
      if (tp <= entry) {
        toast.error('Take profit must be above entry price for buy orders');
        return;
      }
    } else {
      if (sl <= entry) {
        toast.error('Stop loss must be above entry price for sell orders');
        return;
      }
      if (tp >= entry) {
        toast.error('Take profit must be below entry price for sell orders');
        return;
      }
    }

    setLoading(true);
    setOcoSide(side);

    try {
      const response = await fetch('/api/execution/place-oco', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pair: ocoPair,
          side: side,
          volume: ocoVolume,
          entryPrice: ocoEntryPrice,
          stopLoss: ocoStopLoss,
          takeProfit: ocoTakeProfit,
          validate: false,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('OCO order placed successfully!');
        // Reset form
        setOcoVolume('0.001');
        setOcoEntryPrice('50000');
        setOcoStopLoss('48500');
        setOcoTakeProfit('53000');
      } else {
        // Provide more specific error messages
        const errorMsg = data.details || data.error || 'Failed to place OCO order';
        
        if (errorMsg.includes('Insufficient funds') || errorMsg.includes('EOrder:Insufficient funds')) {
          toast.error('❌ Insufficient funds in Kraken account. Please deposit funds or use validate mode for testing.');
        } else if (errorMsg.includes('Invalid key') || errorMsg.includes('Permission denied')) {
          toast.error('❌ Kraken API authentication error. Check your API keys.');
        } else {
          toast.error(`❌ ${errorMsg}`);
        }
      }
    } catch (error: any) {
      console.error('Error placing OCO order:', error);
      toast.error(error.message || 'Error placing OCO order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trading Panel</CardTitle>
        <CardDescription>Place market or OCO orders</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Order Type Selection */}
        <div className="flex items-center gap-2 mb-6 border-b pb-2">
          <Button
            variant={orderType === 'simple' ? 'default' : 'ghost'}
            className="flex items-center gap-2"
            onClick={() => setOrderType('simple')}
          >
            <Zap className="w-4 h-4" />
            Simple Mode
          </Button>
          <Button
            variant={orderType === 'oco' ? 'default' : 'ghost'}
            className="flex items-center gap-2"
            onClick={() => setOrderType('oco')}
          >
            <Shield className="w-4 h-4" />
            OCO Mode
          </Button>
        </div>

        {/* Simple Order */}
        {orderType === 'simple' && (
          <div className="space-y-4">
            <div className="mb-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSimplePair('BTCUSD');
                  setSimpleType('market');
                  setSimpleVolume('0.001');
                }}
                className="text-xs"
              >
                Fill Example Values
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Trading Pair</Label>
                <Input
                  value={simplePair}
                  onChange={(e) => setSimplePair(e.target.value)}
                  placeholder="BTCUSD"
                />
              </div>

              <div className="space-y-2">
                <Label>Order Type</Label>
                <Select value={simpleType} onValueChange={setSimpleType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="market">Market</SelectItem>
                    <SelectItem value="limit">Limit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Volume (Example: 0.001 BTC)</Label>
                <Input
                  type="number"
                  step="0.00001"
                  value={simpleVolume}
                  onChange={(e) => setSimpleVolume(e.target.value)}
                  placeholder="0.001"
                  required
                />
              </div>

              {simpleType === 'limit' && (
                <div className="space-y-2">
                  <Label>Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={simplePrice}
                    onChange={(e) => setSimplePrice(e.target.value)}
                    placeholder="50000.00"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button
                id="buy-simple-order-btn"
                data-testid="buy-simple-order"
                aria-label="Place buy order"
                onClick={() => handleSimpleOrder('buy')}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
                type="button"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                {loading ? 'Processing...' : 'Buy'}
              </Button>

              <Button
                id="sell-simple-order-btn"
                data-testid="sell-simple-order"
                aria-label="Place sell order"
                onClick={() => handleSimpleOrder('sell')}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700"
                type="button"
              >
                <TrendingDown className="w-4 h-4 mr-2" />
                {loading ? 'Processing...' : 'Sell'}
              </Button>
            </div>
          </div>
        )}

        {/* OCO Order */}
        {orderType === 'oco' && (
          <div className="space-y-4">
            <div className="mb-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOcoPair('BTCUSD');
                  setOcoVolume('0.001');
                  setOcoEntryPrice('50000');
                  setOcoStopLoss('48500');
                  setOcoTakeProfit('53000');
                }}
                className="text-xs"
              >
                Fill Example Values
              </Button>
            </div>
            <div className="space-y-2">
              <Label>Trading Pair</Label>
              <Input
                value={ocoPair}
                onChange={(e) => setOcoPair(e.target.value)}
                placeholder="BTCUSD"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Volume</Label>
                <Input
                  type="number"
                  step="0.00001"
                  value={ocoVolume}
                  onChange={(e) => setOcoVolume(e.target.value)}
                  placeholder="0.001"
                />
              </div>

              <div className="space-y-2">
                <Label>Entry Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={ocoEntryPrice}
                  onChange={(e) => setOcoEntryPrice(e.target.value)}
                  placeholder="50000.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Stop Loss (-3%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={ocoStopLoss}
                  onChange={(e) => setOcoStopLoss(e.target.value)}
                  placeholder="48500.00"
                />
              </div>

              <div className="space-y-2">
                <Label>Take Profit (+6%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={ocoTakeProfit}
                  onChange={(e) => setOcoTakeProfit(e.target.value)}
                  placeholder="53000.00"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button
                id="buy-oco-order-btn"
                data-testid="buy-oco-order"
                aria-label="Place buy OCO order with stop-loss and take-profit"
                onClick={() => handleOCOOrder('buy')}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
                type="button"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                {loading ? 'Processing...' : 'Buy OCO'}
              </Button>

              <Button
                id="sell-oco-order-btn"
                data-testid="sell-oco-order"
                aria-label="Place sell OCO order with stop-loss and take-profit"
                onClick={() => handleOCOOrder('sell')}
                disabled={loading}
                className="bg-red-600 hover:bg-red-700"
                type="button"
              >
                <TrendingDown className="w-4 h-4 mr-2" />
                {loading ? 'Processing...' : 'Sell OCO'}
              </Button>
            </div>

            <div className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
              <p className="font-semibold mb-1">📊 OCO Order Info:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Entry order: Limit order at entry price</li>
                <li>Stop loss: Automatic -3% protection</li>
                <li>Take profit: Automatic +6% target</li>
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
