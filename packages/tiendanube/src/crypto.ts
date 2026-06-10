import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Token-at-rest encryption (AES-256-GCM) and webhook HMAC verification.
 * The encryption key is a base64-encoded 32-byte key (TOKEN_ENCRYPTION_KEY).
 */

const ALG = "aes-256-gcm";

function loadKey(keyB64: string): Buffer {
  const key = Buffer.from(keyB64, "base64");
  if (key.length !== 32) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes (base64-encoded)");
  }
  return key;
}

/** Returns base64(iv[12] | authTag[16] | ciphertext). */
export function encryptToken(plaintext: string, keyB64: string): string {
  const key = loadKey(keyB64);
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALG, key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64");
}

export function decryptToken(payloadB64: string, keyB64: string): string {
  const key = loadKey(keyB64);
  const raw = Buffer.from(payloadB64, "base64");
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(12, 28);
  const enc = raw.subarray(28);
  const decipher = createDecipheriv(ALG, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

/**
 * Verify a Tiendanube webhook. The signature header is `x-linkedstore-hmac-sha256`
 * and equals hex(HMAC_SHA256(rawBody, appClientSecret)). Compare in constant time.
 * Pass the RAW request body (not re-serialized JSON).
 */
export function verifyWebhookHmac(rawBody: string, headerHmac: string, clientSecret: string): boolean {
  const expected = createHmac("sha256", clientSecret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(headerHmac ?? "", "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
