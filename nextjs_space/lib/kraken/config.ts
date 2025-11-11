
export interface KrakenConfig {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  apiVersion: string;
}

/**
 * Load Kraken credentials from environment variables
 */
export function loadKrakenCredentials(): KrakenConfig {
  try {
    // Read credentials from environment variables
    const apiKey = process.env.KRAKEN_API_KEY;
    const apiSecret = process.env.KRAKEN_API_SECRET;

    if (!apiKey || !apiSecret) {
      throw new Error(
        'Kraken API credentials not found. Please set KRAKEN_API_KEY and KRAKEN_API_SECRET environment variables.'
      );
    }

    console.log('✓ Kraken credentials loaded successfully from environment variables');

    return {
      apiKey,
      apiSecret,
      baseUrl: 'https://api.kraken.com',
      apiVersion: '0',
    };
  } catch (error) {
    console.error('Error loading Kraken credentials:', error);
    throw error;
  }
}

/**
 * Get Kraken API base URL
 */
export function getKrakenApiUrl(): string {
  return process.env.KRAKEN_API_URL || 'https://api.kraken.com';
}

/**
 * Get Kraken WebSocket URL
 */
export function getKrakenWsUrl(): string {
  return process.env.KRAKEN_WS_URL || 'wss://ws.kraken.com';
}
