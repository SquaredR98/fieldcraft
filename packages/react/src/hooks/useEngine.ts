import { useRef } from "react";
import {
  createEngine,
  createFlowEngine,
  type EngineOptions,
  type FlowEngineOptions,
  type FlowInput,
  type FormEngine,
  type FormEngineSchema,
  type LeanEngine,
} from "@squaredr/fieldcraft";

export type EngineInput = FormEngineSchema | FlowInput;

const isFlowInput = (input: EngineInput): input is FlowInput => "flow" in input;

/**
 * Creates the engine once and returns the real object: every method, no
 * wrapper. A schema gives the full engine; a flow map (`{ flow, content? }`)
 * gives the lean one, which can load its text step by step.
 *
 * Later changes to `input` or `options` are ignored. To start over with a
 * different form, change the component's `key`. The engine is never
 * destroyed on unmount: React Strict Mode unmounts and remounts once, and a
 * destroyed engine would leave the second mount subscribed to a dead one.
 *
 * @example
 * const engine = useEngine(schema, { onSubmit: save });
 * return <FormRenderer engine={engine} />;
 */
export function useEngine(schema: FormEngineSchema, options?: EngineOptions): FormEngine;
export function useEngine(input: FlowInput, options?: FlowEngineOptions): LeanEngine;
export function useEngine(
  input: EngineInput,
  options?: FlowEngineOptions,
): FormEngine | LeanEngine {
  const engine = useRef<FormEngine | LeanEngine | null>(null);
  if (engine.current === null) {
    engine.current = isFlowInput(input)
      ? createFlowEngine(input, options)
      : createEngine(input, options);
  }
  return engine.current;
}
