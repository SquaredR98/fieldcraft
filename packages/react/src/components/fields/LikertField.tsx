import type { LikertConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Label } from "../ui/label";
import { cn } from "../../utils/cn";
import { fieldDomId } from "../../hooks/useDomId";

export function LikertField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const config = field.config as LikertConfig | undefined;
  // Support both field.options (standard) and config.labels (builder shorthand)
  const options = (field.options?.length ? field.options : undefined)
    ?? (config?.labels ?? []).map((label, i) => ({ label, value: String(i + 1) }));
  const current = value as string | number | undefined;
  const hasError = touched && !!error?.length;

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <RadioGroup
        {...groupAria(field, hasError)}
        value={current != null ? String(current) : ""}
        onValueChange={(val) => { onChange(val); onBlur(); }}
        disabled={disabled || readonly}
        className="flex flex-wrap gap-2"
        aria-label={field.label}
        onFocus={onFocus}
        {...(hasError ? { "aria-invalid": true } : {})}
      >
        {options.map((opt) => {
          const optId = `${fieldDomId(field)}-${opt.value}`;
          const isSelected = current != null && String(current) === String(opt.value);
          return (
            <Label
              key={String(opt.value)}
              htmlFor={optId}
              className={cn(
                "flex items-center justify-center px-4 py-2 rounded-md border text-sm font-medium transition-colors cursor-pointer select-none",
                isSelected
                  ? "fc-option-filled"
                  : "border-input bg-transparent text-foreground hover:bg-accent",
                (disabled || readonly) && "cursor-not-allowed opacity-50",
              )}
            >
              <RadioGroupItem value={String(opt.value)} id={optId} className="sr-only" />
              <span>{opt.label}</span>
            </Label>
          );
        })}
      </RadioGroup>
    </FieldWrapper>
  );
}
