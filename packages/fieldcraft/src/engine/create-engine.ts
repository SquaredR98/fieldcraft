import { validateSchema } from "../schema/schema-validator";
import type { FormEngineSchema } from "../types/schema";
import { buildEngine, type EngineOptions, type FormEngine } from "./build-engine";

export type { EngineOptions, FormEngine, ValidationResult } from "./build-engine";

/**
 * Validates an authoring schema (the full check, with zod), then builds the
 * engine. Same API and behaviour as @squaredr/fieldcraft-core. The engine
 * itself lives in build-engine.ts, which never imports the validator, so the
 * /lean entry can run it without shipping zod.
 */
export function createEngine(rawSchema: FormEngineSchema, options?: EngineOptions): FormEngine {
  return buildEngine(validateSchema(rawSchema), options);
}
