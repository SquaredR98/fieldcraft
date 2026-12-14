import type { LegalNameConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, fieldAria, groupAria } from "./FieldWrapper";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import { fieldDomId } from "../../hooks/useDomId";

export function LegalNameField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const config = field.config as LegalNameConfig | undefined;
  const hasError = !!(touched && error?.length);
  const nameValue = (value as { first?: string; middle?: string; last?: string; suffix?: string }) ?? {};
  const showMiddle = config?.showMiddleName !== false;
  const showSuffix = config?.showSuffix === true;

  const update = (part: string, val: string) => {
    onChange({ ...nameValue, [part]: val });
  };

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div className="flex gap-3" role="group" {...groupAria(field, hasError)}>
        <div className="flex flex-col gap-1.5 flex-1">
          <Label htmlFor={`${fieldDomId(field)}-first`} className="text-xs">
            {t("name.first")}
          </Label>
          <Input
            {...fieldAria(field, hasError)}
            id={`${fieldDomId(field)}-first`}
            type="text"
            value={nameValue.first ?? ""}
            disabled={disabled}
            readOnly={readonly}
            onChange={(e) => update("first", e.target.value)}
            onBlur={onBlur}
            onFocus={onFocus}
            autoComplete="given-name"
          />
        </div>
        {showMiddle && (
          <div className="flex flex-col gap-1.5 flex-1">
            <Label htmlFor={`${fieldDomId(field)}-middle`} className="text-xs">
              {t("name.middle")}
            </Label>
            <Input
              {...fieldAria(field, hasError)}
              id={`${fieldDomId(field)}-middle`}
              type="text"
              value={nameValue.middle ?? ""}
              disabled={disabled}
              readOnly={readonly}
              onChange={(e) => update("middle", e.target.value)}
              onBlur={onBlur}
              onFocus={onFocus}
              autoComplete="additional-name"
            />
          </div>
        )}
        <div className="flex flex-col gap-1.5 flex-1">
          <Label htmlFor={`${fieldDomId(field)}-last`} className="text-xs">
            {t("name.last")}
          </Label>
          <Input
            {...fieldAria(field, hasError)}
            id={`${fieldDomId(field)}-last`}
            type="text"
            value={nameValue.last ?? ""}
            disabled={disabled}
            readOnly={readonly}
            onChange={(e) => update("last", e.target.value)}
            onBlur={onBlur}
            onFocus={onFocus}
            autoComplete="family-name"
          />
        </div>
        {showSuffix && (
          <div className="flex flex-col gap-1.5 w-24">
            <Label htmlFor={`${fieldDomId(field)}-suffix`} className="text-xs">
              {t("name.suffix")}
            </Label>
            <Input
              {...fieldAria(field, hasError)}
              id={`${fieldDomId(field)}-suffix`}
              type="text"
              placeholder={t("name.suffixPlaceholder")}
              value={nameValue.suffix ?? ""}
              disabled={disabled}
              readOnly={readonly}
              onChange={(e) => update("suffix", e.target.value)}
              onBlur={onBlur}
              onFocus={onFocus}
              autoComplete="honorific-suffix"
            />
          </div>
        )}
      </div>
    </FieldWrapper>
  );
}
