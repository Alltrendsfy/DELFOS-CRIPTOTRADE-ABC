
import { generateNonce, generateSignature } from './auth';
import { loadKrakenCredentials } from './config';
import type {
  KrakenAPIResponse,
  KrakenServerTime,
  KrakenAssetInfo,
  KrakenPairInfo,
  KrakenTickerInfo,
  KrakenOHLC,
  KrakenBalance,
  KrakenTradeBalance,
  KrakenOpenOrders,
  KrakenClosedOrders,
} from './types';

/**
 * Kraken REST API Client
 */
export class KrakenRestClient {
  private baseUrl: string;
  private apiVersion: string;
  private apiKey: string | null;
  private apiSecret: string | null;
  private credentialsLoaded: boolean;

  constructor() {
    this.baseUrl = 'https://api.kraken.com';
    this.apiVersion = '0';
    this.apiKey = null;
    this.apiSecret = null;
    this.credentialsLoaded = false;
  }

  private ensureCredentials() {
    if (!this.credentialsLoaded) {
      try {
        const config = loadKrakenCredentials();
        this.baseUrl = config.baseUrl;
        this.apiVersion = config.apiVersion;
        this.apiKey = config.apiKey;
        this.apiSecret = config.apiSecret;
        this.credentialsLoaded = true;
      } catch (error) {
        throw new Error('Failed to load Kraken credentials. Please ensure API keys are configured.');
      }
    }
  }

  /**
   * Make a request to a public Kraken endpoint
   */
  private async publicRequest<T>(
    endpoint: string,
    params: Record<string, any> = {}
  ): Promise<T> {
    const url = new URL(`${this.baseUrl}/${this.apiVersion}/public/${endpoint}`);

    // Add query parameters
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null) {
        url.searchParams.append(key, params[key].toString());
      }
    });

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: KrakenAPIResponse<T> = await response.json();

      if (data.error && data.error.length > 0) {
        throw new Error(`Kraken API Error: ${data.error.join(', ')}`);
      }

      if (!data.result) {
        throw new Error('No result in Kraken API response');
      }

      return data.result;
    } catch (error) {
      console.error(`Kraken API Error (${endpoint}):`, error);
      throw error;
    }
  }

  /**
   * Make a request to a private Kraken endpoint
   */
  private async privateRequest<T>(
    endpoint: string,
    params: Record<string, any> = {}
  ): Promise<T> {
    this.ensureCredentials();
    
    if (!this.apiKey || !this.apiSecret) {
      throw new Error('Kraken API credentials not loaded');
    }

    const path = `/${this.apiVersion}/private/${endpoint}`;
    const url = `${this.baseUrl}${path}`;

    // Add nonce
    const nonce = generateNonce();
    const postData = new URLSearchParams({
      nonce,
      ...params,
    });

    // Generate signature
    const signature = generateSignature(path, postData, this.apiSecret);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'API-Key': this.apiKey,
          'API-Sign': signature,
        },
        body: postData.toString(),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: KrakenAPIResponse<T> = await response.json();

      if (data.error && data.error.length > 0) {
        throw new Error(`Kraken API Error: ${data.error.join(', ')}`);
      }

      if (!data.result) {
        throw new Error('No result in Kraken API response');
      }

      return data.result;
    } catch (error) {
      console.error(`Kraken API Error (${endpoint}):`, error);
      throw error;
    }
  }

  // ===== PUBLIC ENDPOINTS =====

  /**
   * Get server time
   */
  async getServerTime(): Promise<KrakenServerTime> {
    return this.publicRequest<KrakenServerTime>('Time');
  }

  /**
   * Get system status
   */
  async getSystemStatus(): Promise<{ status: string; timestamp: string }> {
    return this.publicRequest<{ status: string; timestamp: string }>('SystemStatus');
  }

  /**
   * Get asset info
   */
  async getAssetInfo(assets?: string[]): Promise<KrakenAssetInfo> {
    const params: Record<string, any> = {};
    if (assets && assets.length > 0) {
      params.asset = assets.join(',');
    }
    return this.publicRequest<KrakenAssetInfo>('Assets', params);
  }

  /**
   * Get tradable asset pairs
   */
  async getTradablePairs(pairs?: string[]): Promise<KrakenPairInfo> {
    const params: Record<string, any> = {};
    if (pairs && pairs.length > 0) {
      params.pair = pairs.join(',');
    }
    return this.publicRequest<KrakenPairInfo>('AssetPairs', params);
  }

  /**
   * Get ticker information
   */
  async getTickerInfo(pairs: string[]): Promise<KrakenTickerInfo> {
    return this.publicRequest<KrakenTickerInfo>('Ticker', {
      pair: pairs.join(','),
    });
  }

  /**
   * Get OHLC (candlestick) data
   */
  async getOHLCData(
    pair: string,
    interval: number = 1,
    since?: number
  ): Promise<KrakenOHLC> {
    const params: Record<string, any> = {
      pair,
      interval,
    };
    if (since) {
      params.since = since;
    }
    return this.publicRequest<KrakenOHLC>('OHLC', params);
  }

  /**
   * Get order book
   */
  async getOrderBook(pair: string, count: number = 10): Promise<any> {
    return this.publicRequest('Depth', { pair, count });
  }

  /**
   * Get recent trades
   */
  async getRecentTrades(pair: string, since?: number): Promise<any> {
    const params: Record<string, any> = { pair };
    if (since) {
      params.since = since;
    }
    return this.publicRequest('Trades', params);
  }

  // ===== PRIVATE ENDPOINTS =====

  /**
   * Get account balance
   */
  async getAccountBalance(): Promise<KrakenBalance> {
    return this.privateRequest<KrakenBalance>('Balance');
  }

  /**
   * Get trade balance
   */
  async getTradeBalance(asset: string = 'ZUSD'): Promise<KrakenTradeBalance> {
    return this.privateRequest<KrakenTradeBalance>('TradeBalance', { asset });
  }

  /**
   * Get open orders
   */
  async getOpenOrders(): Promise<KrakenOpenOrders> {
    return this.privateRequest<KrakenOpenOrders>('OpenOrders');
  }

  /**
   * Get closed orders
   */
  async getClosedOrders(start?: number, end?: number): Promise<KrakenClosedOrders> {
    const params: Record<string, any> = {};
    if (start) params.start = start;
    if (end) params.end = end;
    return this.privateRequest<KrakenClosedOrders>('ClosedOrders', params);
  }

  /**
   * Get trades history
   */
  async getTradesHistory(start?: number, end?: number): Promise<any> {
    const params: Record<string, any> = { trades: true };
    if (start) params.start = start;
    if (end) params.end = end;
    return this.privateRequest('TradesHistory', params);
  }

  /**
   * Get ledger info
   */
  async getLedgerInfo(start?: number, end?: number): Promise<any> {
    const params: Record<string, any> = {};
    if (start) params.start = start;
    if (end) params.end = end;
    return this.privateRequest('Ledgers', params);
  }

  /**
   * Add order (place a trade)
   */
  async addOrder(params: {
    pair: string;
    type: 'buy' | 'sell';
    ordertype: string;
    volume: string;
    price?: string;
    price2?: string;
    validate?: boolean;
  }): Promise<any> {
    return this.privateRequest('AddOrder', params);
  }

  /**
   * Cancel order
   */
  async cancelOrder(params: { txid: string }): Promise<any> {
    return this.privateRequest('CancelOrder', params);
  }

  /**
   * Get open positions
   */
  async getOpenPositions(): Promise<any> {
    return this.privateRequest('OpenPositions');
  }

  /**
   * Query orders info
   */
  async queryOrders(txids: string[]): Promise<any> {
    return this.privateRequest('QueryOrders', { txid: txids.join(',') });
  }

  /**
   * Query trades info
   */
  async queryTrades(txids: string[]): Promise<any> {
    return this.privateRequest('QueryTrades', { txid: txids.join(',') });
  }
}

// Export singleton instance
export const krakenClient = new KrakenRestClient();
