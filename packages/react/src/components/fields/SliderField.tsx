import type { SliderConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { Slider } from "../ui/slider";

export function SliderField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const config = field.config as SliderConfig | undefined;
  const min = config?.min ?? 0;
  const max = config?.max ?? 100;
  const step = config?.step ?? 1;
  const current = (value as number) ?? min;
  // The thumb is what takes focus. ARIA does not allow aria-required on a slider.
  const thumbAria = { ...groupAria(field, !!(touched && error?.length)), "aria-required": undefined };

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div className="flex flex-col gap-2 pt-1">
        <Slider
          thumbProps={thumbAria}
          min={min}
          max={max}
          step={step}
          value={[current]}
          disabled={disabled || readonly}
          onValueChange={(vals) => onChange(vals[0])}
          onValueCommit={() => onBlur()}
          onFocus={onFocus}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{config?.minLabel ?? min}</span>
          {config?.showValue !== false && (
            <span className="font-medium text-foreground">{current}</span>
          )}
          <span>{config?.maxLabel ?? max}</span>
        </div>
      </div>
    </FieldWrapper>
  );
}
