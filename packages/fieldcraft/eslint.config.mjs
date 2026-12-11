// Shared readability rules for the 2.0 code.
import readable from "@squaredr/eslint-config/readable.mjs";

export default [
  // Copied byte-for-byte from core (see port-ledger.md). They come under these
  // rules at their first deliberate change, not before.
  { ignores: ["src/types/**"] },
  ...readable,
];
