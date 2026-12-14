import { useState } from "react";
import type { MultiSelectConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { Checkbox } from "../ui/checkbox";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { cn } from "../../utils/cn";
import { useLayout } from "../../layouts/LayoutContext";
import { choiceKey } from "../../utils/choice-keys";
import { useSlots } from "../../slots/SlotsContext";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import { fieldDomId } from "../../hooks/useDomId";

const LAYOUT_CLASSES: Record<string, string> = {
  vertical: "flex flex-col gap-2",
  horizontal: "flex flex-wrap gap-2",
  grid: "grid grid-cols-2 gap-2",
};

export function MultiSelectField({
  field,
  value,
  error,
  touched,
  disabled,
  readonly,
  onChange,
  onBlur,
  onFocus,
}: FieldProps) {
  const t = useText(fieldMessages);

  const hasError = !!(touched && error?.length);
  const config = field.config as MultiSelectConfig | undefined;
  const options = field.options ?? [];
  const selected = (value as (string | number | boolean)[]) ?? [];
  const maxSelections = config?.maxSelections;
  // The field's own layout wins; otherwise the form's (vertical in card).
  const frame = useLayout();
  const { ChoiceKey } = useSlots();
  const layout = config?.layout ?? frame.choices;
  const allowOther = config?.allowOther === true;
  const otherLabel = config?.otherLabel ?? t("choice.other");

  const optionValues = new Set(options.map((o) => String(o.value)));
  const otherValues = selected.filter((v) => !optionValues.has(String(v)));
  const hasOtherSelected = otherValues.length > 0;
  const [otherText, setOtherText] = useState(hasOtherSelected ? String(otherValues[0]) : "");

  const toggle = (optValue: string | number | boolean, exclusive?: boolean) => {
    let next: (string | number | boolean)[];
    if (exclusive) {
      next = selected.includes(optValue) ? [] : [optValue];
    } else if (selected.includes(optValue)) {
      next = selected.filter((v) => v !== optValue);
    } else {
      const nonExclusive = selected.filter((v) => !options.find((o) => o.value === v)?.exclusive);
      if (maxSelections && nonExclusive.length >= maxSelections) return;
      next = [...nonExclusive, optValue];
    }
    onChange(next);
    onBlur();
  };

  const toggleOther = () => {
    if (hasOtherSelected) {
      onChange(selected.filter((v) => optionValues.has(String(v))));
    } else {
      const text = otherText || "";
      if (maxSelections && selected.length >= maxSelections) return;
      onChange([...selected, text]);
    }
    onBlur();
  };

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div
        className={LAYOUT_CLASSES[layout] ?? LAYOUT_CLASSES.vertical}
        role="group"
        {...groupAria(field, hasError)}
        onFocus={onFocus}
      >
        {options.map((opt, index) => {
          const checked = selected.includes(opt.value);
          const optId = `${fieldDomId(field)}-${opt.value}`;
          return (
            <Label
              key={String(opt.value)}
              htmlFor={optId}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors font-normal",
                checked ? "fc-option-active" : "border-input hover:bg-accent",
                disabled && "cursor-not-allowed opacity-50",
              )}
            >
              {choiceKey(frame.keys, index) !== undefined && (
                <span
                  className={ChoiceKey ? undefined : "fc-choice-key"}
                  data-slot="choice-key"
                  aria-hidden="true"
                >
                  {ChoiceKey ? (
                    <ChoiceKey label={choiceKey(frame.keys, index)!} index={index} selected={checked} />
                  ) : (
                    choiceKey(frame.keys, index)
                  )}
                </span>
              )}
              <Checkbox
                id={optId}
                checked={checked}
                disabled={disabled || readonly}
                onCheckedChange={() => toggle(opt.value, opt.exclusive)}
              />
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  {opt.icon && <span>{opt.icon}</span>}
                  <span className="text-sm font-medium">{opt.label}</span>
                </div>
                {opt.helpText && (
                  <span className="text-xs text-muted-foreground">{opt.helpText}</span>
                )}
              </div>
            </Label>
          );
        })}
        {allowOther && (
          <Label
            htmlFor={`${fieldDomId(field)}-other`}
            className={cn(
              "flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors font-normal",
              hasOtherSelected ? "fc-option-active" : "border-input hover:bg-accent",
              disabled && "cursor-not-allowed opacity-50",
            )}
          >
            <Checkbox
              id={`${fieldDomId(field)}-other`}
              checked={hasOtherSelected}
              disabled={disabled || readonly}
              onCheckedChange={toggleOther}
            />
            <span className="text-sm font-medium">{otherLabel}</span>
            {hasOtherSelected && (
              <Input
                type="text"
                value={otherText}
                placeholder={t("choice.otherPlaceholder")}
                className="ml-2 h-7 text-sm flex-1"
                disabled={disabled || readonly}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  setOtherText(e.target.value);
                  const withoutOld = selected.filter((v) => optionValues.has(String(v)));
                  onChange([...withoutOld, e.target.value]);
                }}
                onBlur={onBlur}
                autoFocus
              />
            )}
          </Label>
        )}
      </div>
    </FieldWrapper>
  );
}
