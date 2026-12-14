import type { FormEngineTheme, FormState, Question } from "@squaredr/fieldcraft";
import { useDomId } from "../hooks/useDomId";
import type { FieldRegistry } from "../registry/field-registry";
import { cn } from "../utils/cn";
import { isDev, warnUnsupportedField } from "../utils/dev-warnings";
import { useUnsupportedFieldHandler } from "../registry/FieldRegistryContext";
import { useSlots } from "../slots/SlotsContext";
import { useGhost } from "../loading/LoadingContext";
import { SkeletonField } from "./SkeletonField";
import { useInterpolate } from "../interpolation/InterpolationContext";
import { interpolateField } from "../utils/interpolate-field";

export type FieldRendererProps = {
  field: Question;
  value: unknown;
  error?: string[];
  /** Messages from warning / info rules: shown, never blocking. */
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
  /** Grid variables from the section (`placementStyle`). */
  placement?: Record<string, string>;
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
  placement,
}: FieldRendererProps) {
  const { Notice } = useSlots();
  const domId = useDomId();
  const shown = { ...interpolateField(field, useInterpolate()), domId: domId(field.id) };
  // Called before any early return — hooks cannot be conditional.
  const onUnsupportedField = useUnsupportedFieldHandler();

  const ghost = useGhost();
  const Component = ghost ? SkeletonField : registry[field.type];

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

  // Width comes from the section's grid (placementStyle), not from here.
  const style = { ...placement, ...field.layout?.style } as React.CSSProperties;

  return (
    <div
      className={cn("w-full", field.layout?.className)}
      style={Object.keys(style).length > 0 ? style : undefined}
      data-field-id={field.id}
    >
      <Component
        field={shown}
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
      {!ghost && touched && notices && notices.length > 0 && Notice && <Notice fieldId={field.id} notices={notices} />}
      {!ghost && touched && notices && notices.length > 0 && !Notice && (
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
