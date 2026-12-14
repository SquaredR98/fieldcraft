// Refuses encryption settings that would store plain text: an unset key
// variable, or fields listed without a key. Checked when an adapter is
// created, so a server fails at start-up rather than on a submission.

type EncryptionSettings = { encryptFields?: string[]; encryptionKey?: string };

export function guardEncryption(
  config: EncryptionSettings,
  options: { keyAloneEncrypts: boolean },
): void {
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
    return;
  }
  if (Buffer.from(key, "base64").length !== 32) {
    throw new Error("Encryption key must be exactly 32 bytes (base64-encoded)");
  }
  if (!options.keyAloneEncrypts && fields.length === 0) {
    throw new Error("encryptionKey without encryptFields encrypts nothing: list the fields to encrypt");
  }
}
