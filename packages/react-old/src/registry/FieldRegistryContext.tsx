import { createContext, useContext } from "react";
import type { FieldRegistry } from "./field-registry";

/** Called when a schema names a field type with no registered component. */
export type UnsupportedFieldHandler = (
  fieldType: string,
  fieldId: string,
) => void;

const FieldRegistryContext = createContext<FieldRegistry>({});

/*
 * The unsupported-field handler travels by context rather than as a prop.
 * FieldRenderer is reached from four places across three levels
 * (SectionRenderer twice, ConversationalRenderer, RepeaterField), and
 * threading an optional callback through all of them would touch far more
 * surface than the feature is worth. The registry already flows this way.
 */
const UnsupportedFieldContext = createContext<UnsupportedFieldHandler | undefined>(
  undefined,
);

export function FieldRegistryProvider({
  registry,
  onUnsupportedField,
  children,
}: {
  registry: FieldRegistry;
  onUnsupportedField?: UnsupportedFieldHandler;
  children: React.ReactNode;
}) {
  return (
    <FieldRegistryContext.Provider value={registry}>
      <UnsupportedFieldContext.Provider value={onUnsupportedField}>
        {children}
      </UnsupportedFieldContext.Provider>
    </FieldRegistryContext.Provider>
  );
}

export function useFieldRegistry(): FieldRegistry {
  return useContext(FieldRegistryContext);
}

export function useUnsupportedFieldHandler(): UnsupportedFieldHandler | undefined {
  return useContext(UnsupportedFieldContext);
}
