import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import type { FormEngine, Question } from "@squaredr/fieldcraft";
import { useFieldOptions, type FieldOption } from "./useFieldOptions";
import { useFormEngineInContext } from "../engine/EngineContext";
import { useDomId } from "./useDomId";

type Notice = { message: string; severity: "warning" | "info" };

/** One field's state, as `useField` reads it. */
type Snapshot = {
  value: unknown;
  errors: string[];
  notices: Notice[];
  touched: boolean;
  visible: boolean;
  required: boolean;
  disabled: boolean;
  label: string;
  helpText?: string;
  placeholder?: string;
};

export type UseFieldResult = Snapshot & {
  /** The field as the schema has it. */
  field: Question | undefined;
  readonly: boolean;
  /** Choices, for fields that have them: `{ value, label }`. */
  options: FieldOption[];
  /** The first error, once the field has been changed or left (or a submit was tried). */
  error: string | undefined;
  /** Stores a value; validation and logic run as for the built-in fields. */
  setValue: (value: unknown) => void;
  /** Marks the field as left, which shows its errors. `inputProps.onBlur` does this. */
  touch: () => void;
  /** For a `<label>` naming a single control. */
  labelProps: { id: string; htmlFor: string };
  /** For a single control: spread it, then add `value` and `onChange`. */
  inputProps: {
    id: string;
    name: string;
    onBlur: () => void;
    required: boolean | undefined;
    disabled: boolean | undefined;
    readOnly: boolean | undefined;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
    "aria-required": true | undefined;
  };
  /** For a set of controls (radio buttons, several inputs), named by `groupLabelProps`. */
  groupProps: {
    role: "group";
    "aria-labelledby": string;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
    "aria-required": true | undefined;
  };
  /** For the element holding the group's name (not a `<label>`). */
  groupLabelProps: { id: string };
  helpProps: { id: string };
  /** For the element showing `error`. */
  errorProps: { id: string; role: "alert" };
};

const sameList = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((item, i) => item === b[i]);

function read(engine: FormEngine, fieldId: string): Snapshot {
  const state = engine.getState();
  const question = engine.getQuestionById(fieldId);
  const fill = (text: string | undefined) => (text ? engine.interpolate(text) : text);
  return {
    value: state.values[fieldId],
    errors: state.errors[fieldId] ?? [],
    notices: state.notices?.[fieldId] ?? [],
    touched: !!state.touched[fieldId],
    visible: engine.isFieldVisible(fieldId),
    required: engine.isFieldRequired(fieldId),
    disabled: engine.isFieldDisabled(fieldId),
    label: fill(question?.label) ?? "",
    helpText: fill(question?.helpText),
    placeholder: fill(question?.placeholder),
  };
}

function unchanged(a: Snapshot, b: Snapshot): boolean {
  return (
    a.value === b.value &&
    sameList(a.errors, b.errors) &&
    sameList(
      a.notices.map((n) => n.message),
      b.notices.map((n) => n.message),
    ) &&
    a.touched === b.touched &&
    a.visible === b.visible &&
    a.required === b.required &&
    a.disabled === b.disabled &&
    a.label === b.label &&
    a.helpText === b.helpText &&
    a.placeholder === b.placeholder
  );
}

/**
 * Everything a hand-built field needs, from one hook: its value and setter,
 * errors and notices (shown once the field is changed or left), visibility, required
 * and disabled state, options, text with `{{field}}` filled in, and the
 * label / help / error props the built-in fields use, so a custom control is
 * labelled, described and marked invalid the same way. Redraws only when
 * this field changes.
 */
export function useField(fieldId: string): UseFieldResult;
export function useField(engine: FormEngine, fieldId: string): UseFieldResult;
export function useField(engineOrId: FormEngine | string, maybeId?: string): UseFieldResult {
  // Inside a form, useField(id) takes the form's engine; anywhere, pass it.
  const fromForm = useFormEngineInContext();
  const engine = typeof engineOrId === "string" ? fromForm : engineOrId;
  const fieldId = typeof engineOrId === "string" ? engineOrId : (maybeId ?? "");
  if (!engine) {
    throw new Error(
      `useField("${fieldId}") works inside a form. Outside one, pass the engine: useField(engine, id).`,
    );
  }
  const last = useRef<Snapshot | null>(null);
  const subscribe = useCallback((onChange: () => void) => engine.subscribe(onChange), [engine]);
  const getSnapshot = useCallback(() => {
    const next = read(engine, fieldId);
    if (last.current && unchanged(last.current, next)) return last.current;
    last.current = next;
    return next;
  }, [engine, fieldId]);
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const options = useFieldOptions(engine, fieldId);
  const dom = useDomId()(fieldId);

  return useMemo(() => {
    const field = engine.getQuestionById(fieldId);
    const shown = snap.touched && snap.errors.length > 0;
    const ids = { label: `${dom}-label`, help: `${dom}-help`, error: `${dom}-error` };
    const describedBy =
      [snap.helpText ? ids.help : undefined, shown ? ids.error : undefined].filter(Boolean).join(" ") ||
      undefined;
    const readonly = (field as { readonly?: boolean } | undefined)?.readonly === true;
    const touch = () => engine.touchField(fieldId);
    const invalid = shown ? (true as const) : undefined;
    const required = snap.required ? (true as const) : undefined;
    return {
      ...snap,
      notices: snap.touched ? snap.notices : [],
      field,
      readonly,
      options,
      error: shown ? snap.errors[0] : undefined,
      setValue: (value: unknown) => engine.setValue(fieldId, value),
      touch,
      labelProps: { id: ids.label, htmlFor: dom },
      inputProps: {
        id: dom,
        name: fieldId,
        onBlur: touch,
        required: snap.required || undefined,
        disabled: snap.disabled || undefined,
        readOnly: readonly || undefined,
        "aria-describedby": describedBy,
        "aria-invalid": invalid,
        "aria-required": required,
      },
      groupProps: {
        role: "group" as const,
        "aria-labelledby": ids.label,
        "aria-describedby": describedBy,
        "aria-invalid": invalid,
        "aria-required": required,
      },
      groupLabelProps: { id: ids.label },
      helpProps: { id: ids.help },
      errorProps: { id: ids.error, role: "alert" as const },
    };
  }, [engine, fieldId, snap, options, dom]);
}
