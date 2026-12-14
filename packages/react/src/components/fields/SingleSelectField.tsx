import { useState } from "react";
import type { SingleSelectConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { cn } from "../../utils/cn";
import { useLayout } from "../../layouts/LayoutContext";
import { choiceKey } from "../../utils/choice-keys";
import { useSlots } from "../../slots/SlotsContext";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import { fieldDomId } from "../../hooks/useDomId";

const OTHER_VALUE = "__fc_other__";

const LAYOUT_CLASSES: Record<string, string> = {
  vertical: "flex flex-col gap-2",
  horizontal: "flex flex-wrap gap-2",
  grid: "grid grid-cols-2 gap-2",
};

export function SingleSelectField({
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

  const config = field.config as SingleSelectConfig | undefined;
  const options = field.options ?? [];
  const current = value !== undefined && value !== null && value !== "" ? String(value) : undefined;
  const hasError = touched && !!error?.length;
  // The field's own layout wins; otherwise the form's (vertical in card).
  const frame = useLayout();
  const { ChoiceKey } = useSlots();
  const layout = config?.layout ?? frame.choices;
  const allowOther = config?.allowOther === true;
  const otherLabel = config?.otherLabel ?? t("choice.other");

  const isOtherSelected =
    allowOther && current != null && !options.some((opt) => String(opt.value) === current);
  const [otherText, setOtherText] = useState(isOtherSelected ? current : "");

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <RadioGroup
        {...groupAria(field, hasError)}
        value={isOtherSelected ? OTHER_VALUE : current}
        onValueChange={(val) => {
          if (val === OTHER_VALUE) {
            onChange(otherText || "");
          } else {
            onChange(val);
            onBlur();
          }
        }}
        disabled={disabled || readonly}
        className={LAYOUT_CLASSES[layout] ?? LAYOUT_CLASSES.vertical}
        aria-label={field.label}
        onFocus={onFocus}
        {...(hasError ? { "aria-invalid": true } : {})}
      >
        {options.map((opt, index) => {
          const optId = `${fieldDomId(field)}-${opt.value}`;
          const isSelected = current === String(opt.value);
          return (
            <Label
              key={String(opt.value)}
              htmlFor={optId}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors font-normal",
                isSelected ? "fc-option-active" : "border-input hover:bg-accent",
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
                    <ChoiceKey label={choiceKey(frame.keys, index)!} index={index} selected={isSelected} />
                  ) : (
                    choiceKey(frame.keys, index)
                  )}
                </span>
              )}
              <RadioGroupItem value={String(opt.value)} id={optId} />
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
              isOtherSelected ? "fc-option-active" : "border-input hover:bg-accent",
              disabled && "cursor-not-allowed opacity-50",
            )}
          >
            <RadioGroupItem value={OTHER_VALUE} id={`${fieldDomId(field)}-other`} />
            <span className="text-sm font-medium">{otherLabel}</span>
            {isOtherSelected && (
              <Input
                type="text"
                value={otherText}
                placeholder={t("choice.otherPlaceholder")}
                className="ml-2 h-7 text-sm flex-1"
                disabled={disabled || readonly}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  setOtherText(e.target.value);
                  onChange(e.target.value);
                }}
                onBlur={onBlur}
                autoFocus
              />
            )}
          </Label>
        )}
      </RadioGroup>
    </FieldWrapper>
  );
}
