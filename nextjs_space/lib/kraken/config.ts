
import fs from 'fs';
import path from 'path';

export interface KrakenConfig {
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  apiVersion: string;
}

/**
 * Load Kraken credentials from the secrets file
 */
export function loadKrakenCredentials(): KrakenConfig {
  try {
    const secretsPath = path.join(process.env.HOME || '/home/ubuntu', '.config/abacusai_auth_secrets.json');
    
    if (!fs.existsSync(secretsPath)) {
      throw new Error(`Secrets file not found at ${secretsPath}`);
    }

    const secretsContent = fs.readFileSync(secretsPath, 'utf-8');
    const secrets = JSON.parse(secretsContent);

    if (!secrets.Kraken || !secrets.Kraken.secrets) {
      throw new Error('Kraken credentials not found in secrets file');
    }

    const apiKey = secrets.Kraken.secrets.API_KEY?.value;
    const apiSecret = secrets.Kraken.secrets.API_SECRET?.value;

    if (!apiKey || !apiSecret) {
      throw new Error('Kraken API_KEY or API_SECRET not found in secrets file');
    }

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
