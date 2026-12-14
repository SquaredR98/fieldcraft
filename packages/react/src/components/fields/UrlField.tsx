import type { UrlConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, fieldAria } from "./FieldWrapper";
import { Input } from "../ui/input";
import { GROUPED_INPUT, InputGroup } from "../ui/input-group";
import { joinUrl, splitUrl } from "../../utils/prefixed-value";
import { fieldDomId } from "../../hooks/useDomId";

export function UrlField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const config = field.config as UrlConfig | undefined;
  const hasError = !!(touched && error?.length);
  const aria = fieldAria(field, hasError);
  const prefix = config?.prefix === false ? null : (config?.prefix ?? "https://");
  const stored = (value as string) ?? "";

  if (prefix === null) {
    return (
      <FieldWrapper field={field} error={error} touched={touched}>
        <Input
          {...aria}
          type="url"
          value={stored}
          placeholder={field.placeholder ?? "https://"}
          disabled={disabled}
          readOnly={readonly}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onFocus={onFocus}
          autoComplete="url"
        />
      </FieldWrapper>
    );
  }

  const shown = splitUrl(stored, prefix);
  const prefixId = `${fieldDomId(field)}-prefix`;

  return (
    <FieldWrapper field={field} error={error} touched={touched}>
      <InputGroup prefix={shown.prefix} prefixId={prefixId}>
        <Input
          {...aria}
          aria-describedby={[prefixId, aria["aria-describedby"]].filter(Boolean).join(" ")}
          type="text"
          inputMode="url"
          value={shown.text}
          placeholder={field.placeholder ?? "example.com"}
          disabled={disabled}
          readOnly={readonly}
          onChange={(e) => onChange(joinUrl(e.target.value, prefix))}
          onBlur={onBlur}
          onFocus={onFocus}
          autoComplete="url"
          className={GROUPED_INPUT}
        />
      </InputGroup>
    </FieldWrapper>
  );
}
