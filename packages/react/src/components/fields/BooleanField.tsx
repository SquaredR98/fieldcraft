import { onRadioGroupKeyDown, radioTabIndex } from "../../utils/radio-keys";
import type { BooleanConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, fieldAria, groupAria } from "./FieldWrapper";
import { Switch } from "../ui/switch";
import { Checkbox } from "../ui/checkbox";
import { Label } from "../ui/label";
import { cn } from "../../utils/cn";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import { fieldDomId } from "../../hooks/useDomId";

export function BooleanField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const config = field.config as BooleanConfig | undefined;
  const style = config?.style ?? "radio";
  const current = value as boolean | undefined;
  // Resolve labels: field.options takes precedence (backward compat), then config, then defaults
  const trueOpt = field.options?.find((o) => o.value === true);
  const falseOpt = field.options?.find((o) => o.value === false);
  const trueLabel = trueOpt?.label ?? config?.trueLabel ?? t("choice.yes");
  const falseLabel = falseOpt?.label ?? config?.falseLabel ?? t("choice.no");
  const hasError = !!(touched && error && error.length > 0);

  if (style === "toggle") {
    return (
      <FieldWrapper field={field} error={error} touched={touched}>
        <div className="flex items-center gap-3">
          <Switch
            {...fieldAria(field, hasError)}
            checked={current === true}
            onCheckedChange={(checked) => { onChange(checked); onBlur(); }}
            disabled={disabled || readonly}
            onFocus={onFocus}
          />
          <Label htmlFor={fieldDomId(field)} className="text-sm cursor-pointer">
            {current ? trueLabel : falseLabel}
          </Label>
        </div>
      </FieldWrapper>
    );
  }

  if (style === "checkbox") {
    return (
      <FieldWrapper field={field} error={error} touched={touched}>
        <div className="flex items-center gap-2">
          <Checkbox
            {...fieldAria(field, hasError)}
            checked={current === true}
            onCheckedChange={(checked) => { onChange(checked === true); onBlur(); }}
            disabled={disabled || readonly}
            onFocus={onFocus}
          />
          <Label htmlFor={fieldDomId(field)} className="text-sm cursor-pointer">
            {trueLabel}
          </Label>
        </div>
      </FieldWrapper>
    );
  }

  // Default: radio-style button pair
  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div
        className="flex gap-2"
        role="radiogroup"
        {...groupAria(field, hasError)}
        onFocus={onFocus}
        onKeyDown={onRadioGroupKeyDown}
      >
        <button
          type="button"
          role="radio"
          aria-checked={current === true}
          tabIndex={radioTabIndex(current === true, 0, current !== undefined)}
          className={cn(
            "flex-1 h-10 rounded-md border text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            current === true
              ? "fc-option-active"
              : "border-input bg-transparent text-foreground hover:bg-accent",
          )}
          disabled={disabled || readonly}
          onClick={() => { onChange(true); onBlur(); }}
        >
          {trueLabel}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={current === false}
          tabIndex={radioTabIndex(current === false, 1, current !== undefined)}
          className={cn(
            "flex-1 h-10 rounded-md border text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            current === false
              ? "fc-option-active"
              : "border-input bg-transparent text-foreground hover:bg-accent",
          )}
          disabled={disabled || readonly}
          onClick={() => { onChange(false); onBlur(); }}
        >
          {falseLabel}
        </button>
      </div>
    </FieldWrapper>
  );
}
