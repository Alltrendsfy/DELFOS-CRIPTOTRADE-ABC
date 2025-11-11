
/**
 * Kraken Trading Execution Library
 * Handles order placement, cancellation and monitoring
 */

import { krakenClient } from './rest-client';

export interface PlaceOrderParams {
  pair: string;          // Ex: BTCUSD
  side: 'buy' | 'sell';
  orderType: 'market' | 'limit' | 'stop-loss' | 'take-profit';
  volume: string;        // Quantidade
  price?: string;        // Para limit orders
  price2?: string;       // Para stop-loss/take-profit
  validate?: boolean;    // Se true, apenas valida sem executar
}

export interface OCOOrderParams {
  pair: string;
  side: 'buy' | 'sell';
  volume: string;
  entryPrice: string;    // Preço de entrada (para limit order)
  stopLoss: string;      // Preço de stop loss
  takeProfit: string;    // Preço de take profit
  validate?: boolean;
}

/**
 * Place a single order on Kraken
 */
export async function placeOrder(params: PlaceOrderParams): Promise<any> {
  const client = krakenClient;
  
  const orderData: any = {
    ordertype: params.orderType,
    type: params.side,
    volume: params.volume,
    pair: params.pair,
  };

  // Add price for limit orders
  if (params.orderType === 'limit' && params.price) {
    orderData.price = params.price;
  }

  // Add price2 for stop-loss and take-profit
  if ((params.orderType === 'stop-loss' || params.orderType === 'take-profit') && params.price2) {
    orderData.price2 = params.price2;
  }

  // Validation mode
  if (params.validate) {
    orderData.validate = true;
  }

  try {
    const response = await client.addOrder(orderData);
    return response;
  } catch (error: any) {
    console.error('❌ Error placing order:', error);
    throw new Error(error.message || 'Failed to place order');
  }
}

/**
 * Place OCO (One-Cancels-Other) order
 * Creates entry + stop-loss + take-profit orders
 */
export async function placeOCOOrder(params: OCOOrderParams): Promise<{
  entryOrder?: any;
  stopLossOrder?: any;
  takeProfitOrder?: any;
}> {
  const client = krakenClient;
  const results: any = {};

  try {
    // 1. Place entry order (limit)
    console.log('📊 Placing entry order...');
    const entryOrder = await placeOrder({
      pair: params.pair,
      side: params.side,
      orderType: 'limit',
      volume: params.volume,
      price: params.entryPrice,
      validate: params.validate,
    });
    results.entryOrder = entryOrder;

    // If validation only, stop here
    if (params.validate) {
      return results;
    }

    // 2. Place stop-loss order (conditional)
    console.log('🛡️ Placing stop-loss order...');
    const stopLossOrder = await placeOrder({
      pair: params.pair,
      side: params.side === 'buy' ? 'sell' : 'buy', // Opposite side
      orderType: 'stop-loss',
      volume: params.volume,
      price2: params.stopLoss,
    });
    results.stopLossOrder = stopLossOrder;

    // 3. Place take-profit order (conditional)
    console.log('🎯 Placing take-profit order...');
    const takeProfitOrder = await placeOrder({
      pair: params.pair,
      side: params.side === 'buy' ? 'sell' : 'buy', // Opposite side
      orderType: 'take-profit',
      volume: params.volume,
      price2: params.takeProfit,
    });
    results.takeProfitOrder = takeProfitOrder;

    return results;
  } catch (error: any) {
    console.error('❌ Error in OCO order placement:', error);
    throw error;
  }
}

/**
 * Cancel an order by Kraken txid
 */
export async function cancelOrder(txid: string): Promise<any> {
  const client = krakenClient;
  
  try {
    const response = await client.cancelOrder({ txid });
    return response;
  } catch (error: any) {
    console.error('❌ Error cancelling order:', error);
    throw new Error(error.message || 'Failed to cancel order');
  }
}

/**
 * Get open orders for the authenticated account
 */
export async function getOpenOrders(): Promise<any> {
  const client = krakenClient;
  
  try {
    const response = await client.getOpenOrders();
    return response;
  } catch (error: any) {
    console.error('❌ Error fetching open orders:', error);
    throw new Error(error.message || 'Failed to fetch open orders');
  }
}

/**
 * Get closed orders (trades history)
 */
export async function getClosedOrders(): Promise<any> {
  const client = krakenClient;
  
  try {
    const response = await client.getClosedOrders();
    return response;
  } catch (error: any) {
    console.error('❌ Error fetching closed orders:', error);
    throw new Error(error.message || 'Failed to fetch closed orders');
  }
}

/**
 * Get trades history
 */
export async function getTradesHistory(): Promise<any> {
  const client = krakenClient;
  
  try {
    const response = await client.getTradesHistory();
    return response;
  } catch (error: any) {
    console.error('❌ Error fetching trades history:', error);
    throw new Error(error.message || 'Failed to fetch trades history');
  }
}

/**
 * Calculate position size based on risk parameters
 */
export function calculatePositionSize(params: {
  accountBalance: number;
  riskPercentage: number; // Ex: 2% = 0.02
  entryPrice: number;
  stopLossPrice: number;
}): number {
  const { accountBalance, riskPercentage, entryPrice, stopLossPrice } = params;
  
  const riskAmount = accountBalance * riskPercentage;
  const priceRisk = Math.abs(entryPrice - stopLossPrice);
  const priceRiskPercent = priceRisk / entryPrice;
  
  const positionSize = riskAmount / priceRisk;
  
  return positionSize;
}

/**
 * Validate order parameters before execution
 */
export function validateOrderParams(params: PlaceOrderParams): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (!params.pair) {
    errors.push('Trading pair is required');
  }

  if (!params.side || !['buy', 'sell'].includes(params.side)) {
    errors.push('Invalid side. Must be "buy" or "sell"');
  }

  if (!params.orderType || !['market', 'limit', 'stop-loss', 'take-profit'].includes(params.orderType)) {
    errors.push('Invalid order type');
  }

  if (!params.volume || parseFloat(params.volume) <= 0) {
    errors.push('Volume must be greater than 0');
  }

  if (params.orderType === 'limit' && !params.price) {
    errors.push('Price is required for limit orders');
  }

  if ((params.orderType === 'stop-loss' || params.orderType === 'take-profit') && !params.price2) {
    errors.push('Price2 is required for stop-loss/take-profit orders');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
