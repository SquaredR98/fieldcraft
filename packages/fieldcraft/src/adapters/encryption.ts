import crypto from "node:crypto";

// AES-256-GCM for the Postgres and Supabase adapters. A value is
// base64(iv + ciphertext + authTag).

const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function parseKey(keyBase64: string): Buffer {
  const key = Buffer.from(keyBase64, "base64");
  if (key.length !== 32) {
    throw new Error("Encryption key must be exactly 32 bytes (base64-encoded)");
  }
  return key;
}

function encryptWith(plaintext: string, key: Buffer): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, encrypted, cipher.getAuthTag()]).toString("base64");
}

function decryptWith(encoded: string, key: Buffer): string {
  const buf = Buffer.from(encoded, "base64");
  if (buf.length < IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error("Encrypted value is too short to hold an IV and an authentication tag");
  }
  const iv = buf.subarray(0, IV_LENGTH);
  const authTag = buf.subarray(buf.length - AUTH_TAG_LENGTH);
  const ciphertext = buf.subarray(IV_LENGTH, buf.length - AUTH_TAG_LENGTH);
  // A fixed tag length: GCM otherwise accepts a truncated tag, which is easier to forge.
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);
  return decipher.update(ciphertext, undefined, "utf8") + decipher.final("utf8");
}

/** Encrypt a string with AES-256-GCM under a base64-encoded 32-byte key. */
export function encrypt(plaintext: string, keyBase64: string): string {
  return encryptWith(plaintext, parseKey(keyBase64));
}

/** Decrypt a value made by `encrypt`. Throws if it was altered or the key is wrong. */
export function decrypt(encoded: string, keyBase64: string): string {
  return decryptWith(encoded, parseKey(keyBase64));
}

/** Encrypt the listed fields of an answers object; the others stay readable. */
export function encryptFields(
  values: Record<string, unknown>,
  fieldIds: string[],
  keyBase64: string,
): Record<string, unknown> {
  const key = parseKey(keyBase64);
  const result = { ...values };
  for (const fieldId of fieldIds) {
    if (result[fieldId] !== undefined && result[fieldId] !== null) {
      result[fieldId] = encryptWith(JSON.stringify(result[fieldId]), key);
    }
  }
  return result;
}

/** Decrypt the listed fields of an answers object made by `encryptFields`. */
export function decryptFields(
  values: Record<string, unknown>,
  fieldIds: string[],
  keyBase64: string,
): Record<string, unknown> {
  const key = parseKey(keyBase64);
  const result = { ...values };
  for (const fieldId of fieldIds) {
    if (typeof result[fieldId] === "string") {
      result[fieldId] = JSON.parse(decryptWith(result[fieldId] as string, key));
    }
  }
  return result;
}

export type EncryptionConfig = {
  /** Field ids to encrypt one by one; the rest stay readable. Needs `encryptionKey`. */
  encryptFields?: string[];
  /** Base64-encoded 32-byte key. Alone, it encrypts the whole answers object. */
  encryptionKey?: string;
};

/**
 * Checks the encryption settings when an adapter is created and returns what
 * it stores: the answers object (some fields encrypted), the whole object as
 * one encrypted string, or the answers as they are when nothing is configured.
 * Throws rather than store in plain text what was meant to be encrypted.
 */
export function storedAnswers(
  config: EncryptionConfig,
): (values: Record<string, unknown>) => Record<string, unknown> | string {
  const fields = config.encryptFields ?? [];
  const keyGiven = Object.prototype.hasOwnProperty.call(config, "encryptionKey");
  const key = config.encryptionKey;
  if (!key && (keyGiven || fields.length > 0)) {
    throw new Error(
      "encryptionKey is empty: is its environment variable set? Without it the answers " +
        "would be stored in plain text.",
    );
  }
  if (!key) {
    return (values) => values;
  }
  parseKey(key);
  if (fields.length > 0) {
    return (values) => encryptFields(values, fields, key);
  }
  return (values) => encrypt(JSON.stringify(values), key);
}
