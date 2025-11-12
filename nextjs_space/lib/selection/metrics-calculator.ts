
/**
 * DELFOS - Asset Metrics Calculator
 * Calcula métricas quantitativas para seleção de ativos
 */

import { Decimal } from '@prisma/client/runtime/library';

export interface PriceData {
  close: number;
  high: number;
  low: number;
  volume: number;
  timestamp: Date;
}

export interface AssetMetricsInput {
  symbol: string;
  pairSymbol: string;
  currentPrice: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  bidPrice?: number;
  askPrice?: number;
  historicalPrices?: PriceData[]; // Array de preços históricos (para cálculos avançados)
}

export interface CalculatedMetrics {
  // Volume & Liquidez
  volumeUsd: number;
  realVolumeRatio: number | null;
  
  // Spread & Profundidade
  spreadMid: number | null;
  depthTop10: number | null;
  
  // Volatilidade
  atrDaily: number | null;
  volatility7d: number | null;
  volatility30d: number | null;
  
  // Momentum & Tendência
  momentum24h: number | null;
  momentum7d: number | null;
  trendStrength: number | null;
  
  // Médias Móveis
  ema12: number | null;
  ema36: number | null;
  sma50: number | null;
  sma200: number | null;
  
  // Dados de preço
  currentPrice: number;
  high24h: number | null;
  low24h: number | null;
  
  // Qualidade de dados
  historicalDays: number | null;
  
  // Flag de tradabilidade
  passesTradability: boolean;
}

export class MetricsCalculator {
  // Critérios mínimos de tradabilidade (ajustados para mercado cripto real)
  private static readonly TRADABILITY_CRITERIA = {
    MIN_VOLUME_USD: 10_000, // 10k USD (ajustado para incluir mais ativos de médio volume)
    MIN_REAL_VOLUME_RATIO: 0.70, // 70%
    MAX_SPREAD_PCT: 0.05, // 5% (aumentado para ser mais permissivo)
    MIN_DEPTH_USD: 5_000, // 5k USD (reduzido significativamente)
    MIN_HISTORICAL_DAYS: 0, // Removido requisito de histórico (será adicionado futuramente)
    MIN_ATR_PCT: 0.001, // 0.1% (reduzido para ser mais permissivo)
  };

  /**
   * Calcula todas as métricas para um ativo
   */
  static calculateMetrics(input: AssetMetricsInput): CalculatedMetrics {
    const volumeUsd = input.volume24h * input.currentPrice;
    
    // Cálculo de spread
    const spreadMid = this.calculateSpread(input.bidPrice, input.askPrice, input.currentPrice);
    
    // Volatilidade simplificada (baseada em high/low 24h)
    const atrDaily = this.calculateSimpleATR(input.high24h, input.low24h, input.currentPrice);
    
    // Momentum 24h
    const momentum24h = this.calculateMomentum24h(
      input.currentPrice,
      input.historicalPrices
    );
    
    // Cálculos avançados (requerem dados históricos)
    let volatility7d = null;
    let volatility30d = null;
    let momentum7d = null;
    let trendStrength = null;
    let ema12 = null;
    let ema36 = null;
    let sma50 = null;
    let sma200 = null;
    let historicalDays = null;
    
    if (input.historicalPrices && input.historicalPrices.length > 0) {
      historicalDays = input.historicalPrices.length;
      
      // Volatilidade
      volatility7d = this.calculateVolatility(input.historicalPrices.slice(-7));
      volatility30d = this.calculateVolatility(input.historicalPrices.slice(-30));
      
      // Momentum 7d
      if (input.historicalPrices.length >= 7) {
        const price7dAgo = input.historicalPrices[input.historicalPrices.length - 7].close;
        momentum7d = (input.currentPrice - price7dAgo) / price7dAgo;
      }
      
      // Médias móveis
      ema12 = this.calculateEMA(input.historicalPrices, 12);
      ema36 = this.calculateEMA(input.historicalPrices, 36);
      sma50 = this.calculateSMA(input.historicalPrices, 50);
      sma200 = this.calculateSMA(input.historicalPrices, 200);
      
      // Força da tendência (EMA12 vs EMA36)
      if (ema12 !== null && ema36 !== null) {
        trendStrength = (ema12 - ema36) / ema36;
      }
    }
    
    // Valores estimados quando não há dados suficientes
    const realVolumeRatio = 0.85; // Assumir 85% como estimativa conservadora
    // NÃO estimar depthTop10 - usar null quando não há dados reais
    const depthTop10 = null; // Será validado apenas quando houver dados reais
    
    // Verificar tradabilidade
    const passesTradability = this.checkTradability({
      volumeUsd,
      realVolumeRatio,
      spreadMid,
      depthTop10,
      historicalDays: historicalDays || 0,
      atrDaily,
    });
    
    return {
      volumeUsd,
      realVolumeRatio,
      spreadMid,
      depthTop10,
      atrDaily,
      volatility7d,
      volatility30d,
      momentum24h,
      momentum7d,
      trendStrength,
      ema12,
      ema36,
      sma50,
      sma200,
      currentPrice: input.currentPrice,
      high24h: input.high24h,
      low24h: input.low24h,
      historicalDays,
      passesTradability,
    };
  }

  /**
   * Calcula o spread bid-ask
   */
  private static calculateSpread(
    bidPrice: number | undefined,
    askPrice: number | undefined,
    midPrice: number
  ): number | null {
    if (!bidPrice || !askPrice || bidPrice <= 0 || askPrice <= 0) {
      return null;
    }
    
    return (askPrice - bidPrice) / midPrice;
  }

  /**
   * Calcula ATR simplificado (baseado em high-low 24h)
   */
  private static calculateSimpleATR(
    high24h: number,
    low24h: number,
    currentPrice: number
  ): number | null {
    if (!high24h || !low24h || high24h <= 0 || low24h <= 0) {
      return null;
    }
    
    const trueRange = high24h - low24h;
    return trueRange / currentPrice; // Normalizado pelo preço
  }

  /**
   * Calcula momentum 24h
   */
  private static calculateMomentum24h(
    currentPrice: number,
    historicalPrices?: PriceData[]
  ): number | null {
    if (!historicalPrices || historicalPrices.length === 0) {
      return null;
    }
    
    // Pegar preço de ~24h atrás
    const price24hAgo = historicalPrices[historicalPrices.length - 1].close;
    
    if (price24hAgo <= 0) return null;
    
    return (currentPrice - price24hAgo) / price24hAgo;
  }

  /**
   * Calcula volatilidade (desvio padrão dos retornos)
   */
  private static calculateVolatility(prices: PriceData[]): number | null {
    if (prices.length < 2) return null;
    
    // Calcular retornos logarítmicos
    const returns: number[] = [];
    for (let i = 1; i < prices.length; i++) {
      const r = Math.log(prices[i].close / prices[i - 1].close);
      returns.push(r);
    }
    
    // Média dos retornos
    const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    
    // Variância
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
    
    // Desvio padrão (volatilidade)
    return Math.sqrt(variance);
  }

  /**
   * Calcula EMA (Exponential Moving Average)
   */
  private static calculateEMA(prices: PriceData[], period: number): number | null {
    if (prices.length < period) return null;
    
    const k = 2 / (period + 1);
    
    // Iniciar com SMA
    let ema = prices.slice(0, period).reduce((sum, p) => sum + p.close, 0) / period;
    
    // Calcular EMA
    for (let i = period; i < prices.length; i++) {
      ema = prices[i].close * k + ema * (1 - k);
    }
    
    return ema;
  }

  /**
   * Calcula SMA (Simple Moving Average)
   */
  private static calculateSMA(prices: PriceData[], period: number): number | null {
    if (prices.length < period) return null;
    
    const slice = prices.slice(-period);
    const sum = slice.reduce((acc, p) => acc + p.close, 0);
    
    return sum / period;
  }

  /**
   * Verifica se o ativo passa nos critérios de tradabilidade
   */
  private static checkTradability(metrics: {
    volumeUsd: number;
    realVolumeRatio: number | null;
    spreadMid: number | null;
    depthTop10: number | null;
    historicalDays: number;
    atrDaily: number | null;
  }): boolean {
    const criteria = this.TRADABILITY_CRITERIA;
    
    // Volume mínimo
    if (metrics.volumeUsd < criteria.MIN_VOLUME_USD) {
      return false;
    }
    
    // Real volume ratio
    if (metrics.realVolumeRatio !== null && metrics.realVolumeRatio < criteria.MIN_REAL_VOLUME_RATIO) {
      return false;
    }
    
    // Spread máximo
    if (metrics.spreadMid !== null && metrics.spreadMid > criteria.MAX_SPREAD_PCT) {
      return false;
    }
    
    // Profundidade mínima
    if (metrics.depthTop10 !== null && metrics.depthTop10 < criteria.MIN_DEPTH_USD) {
      return false;
    }
    
    // Histórico mínimo
    if (metrics.historicalDays < criteria.MIN_HISTORICAL_DAYS) {
      return false;
    }
    
    // ATR mínimo
    if (metrics.atrDaily !== null && metrics.atrDaily < criteria.MIN_ATR_PCT) {
      return false;
    }
    
    return true;
  }
}
