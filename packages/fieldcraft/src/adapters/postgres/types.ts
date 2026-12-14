import type { FormResponse } from "../../index";

export type PostgresAdapterConfig = {
  /** PostgreSQL connection URL */
  connectionString: string;
  /** Table name for responses (default: "formengine_responses") */
  table?: string;
  /** Field ids to encrypt one by one; the rest stay readable. Needs `encryptionKey`. */
  encryptFields?: string[];
  /**
   * Base64-encoded 32-byte key. With `encryptFields`, those fields are
   * encrypted; alone, the whole answers object is. Passed but empty (an unset
   * environment variable), the adapter throws rather than store plain text.
   */
  encryptionKey?: string;
  /** Enable SSL (default: true in production) */
  ssl?: boolean;
  /** Called after successful insert */
  onSuccess?: (response: FormResponse) => void;
  /** Called on error */
  onError?: (error: Error) => void;
};

export type PostgresDraftAdapterConfig = {
  /** PostgreSQL connection URL */
  connectionString: string;
  /** Table name for drafts (default: "formengine_drafts") */
  table?: string;
  /** Draft time-to-live in hours (default: 72) */
  ttlHours?: number;
  /** Enable SSL */
  ssl?: boolean;
};
