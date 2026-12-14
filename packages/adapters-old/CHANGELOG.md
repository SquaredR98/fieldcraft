# Changelog

All notable changes to `@squaredr/fieldcraft-adapters` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.1] - 2026-12-14

### Security
- **`postgres` and `@paralleldrive/cuid2` peer ranges widened** to `^3.4 || ^4` and `^2.2 || ^3`. With drizzle-orm 0.45 (below), which brings postgres 4, the old `^3.4` made `npm install` fail with ERESOLVE.
- **`drizzle-orm` peer range is now `>=0.45.2 <1`.** It was `^0.35`, which for a 0.x version allows 0.35.x only: every allowed version escapes SQL identifiers improperly (GHSA-gpj5-g38j-94v9), and upgrading drizzle gave a peer warning. Tested against 0.45.4.
- **Adapters no longer store plain text they were asked to encrypt.** `createPostgresAdapter` and `createSupabaseAdapter` throw when created if `encryptFields` is set without a key, if `encryptionKey` is passed but empty (an unset environment variable), or if the key is not 32 bytes; the Supabase adapter also refuses a key without `encryptFields`, which encrypted nothing. Before, each of these stored the answers in plain text without a word. What the adapters store is unchanged.
- Decryption requires the full 16-byte authentication tag, and rejects a value too short to hold one.

### Security
- README: the webhook signature covers the body only, so a captured request can be replayed. Receivers should ignore a submission they have already handled; 2.0 signs the timestamp too. Not changed in 1.x, since it would break every receiver's check.

### Fixed
- The webhook adapter no longer retries a 4xx answer other than 408 and 429. The request was refused, so retrying only delayed the error and could deliver a submission twice.

### Changed
- README: "Moving to 2.0". This package is part of `@squaredr/fieldcraft` 2.0 (`@squaredr/fieldcraft/adapters/postgres, /supabase or /webhook`). 1.x is maintained until 31 December 2027: security fixes and fixes for serious bugs.

## [1.0.1] - 2026-06-18

### Added
- CHANGELOG.md with retroactive entries for all published versions

## [1.0.0] - 2026-05-27

### Added
- Unified `@squaredr/fieldcraft-adapters` package consolidating all adapters
- **Postgres adapter** (`@squaredr/fieldcraft-adapters/postgres`)
  - Response submission and retrieval with Drizzle ORM
  - AES-256-GCM field-level encryption via `encryptionKey` option
  - Draft save/load support via `PostgresDraftAdapter`
  - Configurable callbacks (`onSubmitSuccess`, `onSubmitError`)
- **Supabase adapter** (`@squaredr/fieldcraft-adapters/supabase`)
  - Response submission and retrieval using Supabase client
  - Field-level encryption with AES-256-GCM
  - Schema CRUD operations via `SupabaseSchemaAdapter`
  - Draft save/load support via `SupabaseDraftAdapter`
- **Webhook adapter** (`@squaredr/fieldcraft-adapters/webhook`)
  - POST form submissions to configurable webhook URL
  - HMAC-SHA256 request signing for payload verification
  - Exponential backoff retry logic with configurable attempts
  - Request timeout configuration
  - Custom header and payload transform support
- Subpath exports for tree-shaking (`./postgres`, `./supabase`, `./webhook`)
- CJS + ESM dual-format builds with TypeScript declarations
- README with installation, usage examples, and migration guide

### Fixed
- Core hardening items (M1, M2, C4, C6) aligned with core 1.3.0

## [0.0.0] - 2026-05-22

### Added
- Initial publish placeholder for npm name reservation
