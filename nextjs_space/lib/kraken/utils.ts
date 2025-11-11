
/**
 * Utility functions for Kraken API
 */

/**
 * Convert common crypto symbols to Kraken format
 * BTC -> XXBT, ETH -> XETH, etc.
 */
export function toKrakenSymbol(symbol: string): string {
  const symbolMap: Record<string, string> = {
    BTC: 'XXBT',
    ETH: 'XETH',
    USD: 'ZUSD',
    EUR: 'ZEUR',
    GBP: 'ZGBP',
    JPY: 'ZJPY',
    CAD: 'ZCAD',
    AUD: 'ZAUD',
  };

  return symbolMap[symbol.toUpperCase()] || symbol.toUpperCase();
}

/**
 * Convert Kraken symbol to common format
 * XXBT -> BTC, XETH -> ETH, etc.
 */
export function fromKrakenSymbol(krakenSymbol: string): string {
  const symbolMap: Record<string, string> = {
    XXBT: 'BTC',
    XBT: 'BTC',
    XETH: 'ETH',
    ZUSD: 'USD',
    ZEUR: 'EUR',
    ZGBP: 'GBP',
    ZJPY: 'JPY',
    ZCAD: 'CAD',
    ZAUD: 'AUD',
  };

  const normalized = krakenSymbol.toUpperCase();
  return symbolMap[normalized] || normalized;
}

/**
 * Format a number as currency
 */
export function formatCurrency(value: number | string, decimals: number = 2): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a percentage
 */
export function formatPercentage(value: number | string, decimals: number = 2): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  return `${num >= 0 ? '+' : ''}${num.toFixed(decimals)}%`;
}

/**
 * Calculate percentage change
 */
export function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

/**
 * Parse Kraken pair name to base and quote assets
 * Example: XXBTZUSD -> { base: 'BTC', quote: 'USD' }
 */
export function parsePairName(pairName: string): { base: string; quote: string } {
  // Common patterns
  const patterns = [
    // Crypto/Fiat pairs
    { regex: /^X([A-Z]{3})Z([A-Z]{3})$/, basePrefix: 'X', quotePrefix: 'Z' },
    // Crypto/Crypto pairs
    { regex: /^X([A-Z]{3})X([A-Z]{3})$/, basePrefix: 'X', quotePrefix: 'X' },
    // Simple pairs
    { regex: /^([A-Z]{3,4})([A-Z]{3})$/, basePrefix: '', quotePrefix: '' },
  ];

  for (const pattern of patterns) {
    const match = pairName.match(pattern.regex);
    if (match) {
      const base = fromKrakenSymbol(pattern.basePrefix + match[1]);
      const quote = fromKrakenSymbol(pattern.quotePrefix + match[2]);
      return { base, quote };
    }
  }

  // Fallback: try to split at common quote currencies
  const quotes = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'USDT', 'USDC'];
  for (const quote of quotes) {
    if (pairName.endsWith(quote)) {
      const base = fromKrakenSymbol(pairName.slice(0, -quote.length));
      return { base, quote };
    }
  }

  // Last resort: split in half
  const mid = Math.floor(pairName.length / 2);
  return {
    base: fromKrakenSymbol(pairName.slice(0, mid)),
    quote: fromKrakenSymbol(pairName.slice(mid)),
  };
}

/**
 * Validate if a string is a valid crypto symbol
 */
export function isValidSymbol(symbol: string): boolean {
  return /^[A-Z]{3,5}$/.test(symbol.toUpperCase());
}

/**
 * Sleep utility for rate limiting
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms...`);
        await sleep(delay);
      }
    }
  }

  throw lastError;
}
