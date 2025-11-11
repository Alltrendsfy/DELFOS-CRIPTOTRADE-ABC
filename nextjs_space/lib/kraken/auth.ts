
import crypto from 'crypto';

/**
 * Counter to ensure nonce is always increasing
 */
let nonceCounter = 0;

/**
 * Generate nonce for Kraken API requests
 * Must be an always-increasing value in microseconds
 */
export function generateNonce(): string {
  // Use microseconds (Date.now() * 1000) + counter for uniqueness
  const microseconds = Date.now() * 1000;
  
  // Add counter to ensure uniqueness and always-increasing value
  nonceCounter = (nonceCounter + 1) % 1000;
  
  return (microseconds + nonceCounter).toString();
}

/**
 * Generate API signature for Kraken private endpoints
 * @param path - API endpoint path (e.g., "/0/private/Balance")
 * @param postData - URLSearchParams containing nonce and other data
 * @param secret - Base64-encoded API secret
 * @returns Base64-encoded signature
 */
export function generateSignature(
  path: string,
  postData: URLSearchParams,
  secret: string
): string {
  // Decode the secret from base64
  const secretBuffer = Buffer.from(secret, 'base64');

  // Create SHA256 hash of nonce + postData
  const postDataString = postData.toString();
  const hash = crypto.createHash('sha256');
  hash.update(postData.get('nonce') + postDataString);
  const hashDigest = hash.digest();

  // Concatenate path + hash
  const message = Buffer.concat([Buffer.from(path, 'utf8'), hashDigest]);

  // Create HMAC-SHA512 signature
  const hmac = crypto.createHmac('sha512', secretBuffer);
  hmac.update(message);
  const signature = hmac.digest('base64');

  return signature;
}

/**
 * Validate Kraken credentials format
 */
export function validateCredentials(apiKey: string, apiSecret: string): boolean {
  if (!apiKey || !apiSecret) {
    return false;
  }

  // Basic validation - API keys are typically base64-like strings
  if (apiKey.length < 20 || apiSecret.length < 20) {
    return false;
  }

  return true;
}
