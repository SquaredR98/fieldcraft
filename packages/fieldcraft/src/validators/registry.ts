import type { CustomValidator, AsyncValidator } from "../types/validation";
import { validationMessage, type MessageVars, type ValidationMessageKey, type ValidationMessagesInput } from "./messages";

/**
 * Metadata about a registered validator.
 * @since 1.4.0
 */
export type ValidatorMetadata = {
  /** Validator name. */
  name: string;
  /** Whether this is a custom (sync) or async validator. */
  kind: "custom" | "async";
};

/**
 * Registry for custom and async validators.
 * Custom validators are registered by name and referenced in schema validation rules.
 */
export type ValidatorRegistry = {
  registerCustom(name: string, validator: CustomValidator): void;
  registerAsync(name: string, validator: AsyncValidator): void;
  getCustom(name: string): CustomValidator | undefined;
  getAsync(name: string): AsyncValidator | undefined;
  /** Returns names of all registered validators (custom + async). @since 1.4.0 */
  listAll(): string[];
  /** Returns metadata for a registered validator by name. @since 1.4.0 */
  getMetadata(name: string): ValidatorMetadata | undefined;
  /** The text for a validation message key, from the engine's `messages`. @since 2.0.0 */
  message?(key: ValidationMessageKey, vars?: MessageVars): string;
};

export function createValidatorRegistry(
  customValidators?: Record<string, CustomValidator>,
  asyncValidators?: Record<string, AsyncValidator>,
  messages?: ValidationMessagesInput,
): ValidatorRegistry {
  const customs = new Map<string, CustomValidator>(
    customValidators ? Object.entries(customValidators) : [],
  );
  const asyncs = new Map<string, AsyncValidator>(
    asyncValidators ? Object.entries(asyncValidators) : [],
  );

  return {
    registerCustom(name, validator) {
      customs.set(name, validator);
    },
    registerAsync(name, validator) {
      asyncs.set(name, validator);
    },
    getCustom(name) {
      return customs.get(name);
    },
    getAsync(name) {
      return asyncs.get(name);
    },
    listAll() {
      const names = new Set<string>();
      for (const name of customs.keys()) names.add(name);
      for (const name of asyncs.keys()) names.add(name);
      return [...names].sort();
    },
    message(key, vars) {
      return validationMessage(messages, key, vars);
    },
    getMetadata(name) {
      if (customs.has(name)) return { name, kind: "custom" };
      if (asyncs.has(name)) return { name, kind: "async" };
      return undefined;
    },
  };
}
