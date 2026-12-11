// Shared readability rules for the 2.0 code.
import { readFileSync } from "node:fs";
import readable from "@squaredr/eslint-config/readable.mjs";

// Copied byte-for-byte from core (port-ledger.md). A file leaves this list,
// and comes under these rules, at its first deliberate change.
const ported = JSON.parse(readFileSync(new URL("./ported-files.json", import.meta.url), "utf8"));

export default [{ ignores: ported }, ...readable];
