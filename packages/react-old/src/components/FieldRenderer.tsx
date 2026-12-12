import type { FormEngineTheme, FormState, Question } from "@squaredr/fieldcraft-core";
import type { FieldRegistry } from "../registry/field-registry";
import { cn } from "../utils/cn";
import {
  isDev,
  warnIfDeprecated,
  warnUnsupportedField,
} from "../utils/deprecations";
import { useUnsupportedFieldHandler } from "../registry/FieldRegistryContext";

export type FieldRendererProps = {
  field: Question;
  value: unknown;
  error?: string[];
  /** Messages from warning / info rules: shown, never blocking. @since 1.15.0 */
  notices?: FormState["notices"][string];
  touched: boolean;
  disabled: boolean;
  readonly: boolean;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  onFocus: () => void;
  theme: FormEngineTheme;
  registry: FieldRegistry;
  fieldValues?: Record<string, unknown>;
};

const widthMap: Record<string, string> = {
  half: "w-1/2",
  third: "w-1/3",
};

export function FieldRenderer({
  field,
  value,
  error,
  notices,
  touched,
  disabled,
  readonly,
  onChange,
  onBlur,
  onFocus,
  theme,
  registry,
  fieldValues,
}: FieldRendererProps) {
  // Called before any early return — hooks cannot be conditional.
  const onUnsupportedField = useUnsupportedFieldHandler();

  // The single place every field type is resolved, so the single place a
  // deprecation notice belongs. Fires once per type per session, dev only.
  warnIfDeprecated(field.type);

  const Component = registry[field.type];

  if (!Component) {
    // The respondent is NOT the audience for this. A red alert naming an
    // internal type tells the person filling in the form nothing they can
    // act on, and role="alert" makes a screen reader announce it. In
    // production the field is skipped; the developer gets a console warning
    // and the optional callback instead.
    warnUnsupportedField(field.type);
    onUnsupportedField?.(field.type, field.id);

    if (!isDev()) return null;

    return (
      <div
        className="rounded-md border border-destructive p-3"
        data-fc-unsupported={field.type}
      >
        <p className="text-sm text-destructive">
          No component registered for field type <code>{field.type}</code>.
          This message is development-only.
        </p>
      </div>
    );
  }

  const widthClass = widthMap[field.layout?.width as string] ?? "w-full";

  return (
    <div
      className={cn(widthClass, field.layout?.className)}
      style={field.layout?.style as React.CSSProperties | undefined}
      data-field-id={field.id}
    >
      <Component
        field={field}
        value={value}
        error={error}
        touched={touched}
        disabled={disabled}
        readonly={readonly}
        onChange={onChange}
        onBlur={onBlur}
        onFocus={onFocus}
        theme={theme}
        customProps={field.customProps}
        fieldValues={fieldValues}
      />
      {touched && notices && notices.length > 0 && (
        <ul className="fc-field-notices" aria-live="polite">
          {notices.map((notice) => (
            <li key={notice.message} className="fc-field-notice" data-severity={notice.severity}>
              {notice.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
