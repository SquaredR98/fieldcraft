import { COUNTRIES, type PhoneConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, fieldAria } from "./FieldWrapper";
import { Input } from "../ui/input";
import { GROUPED_INPUT, InputGroup } from "../ui/input-group";
import { codeToFlag, joinPhone, splitPhone } from "../../utils/prefixed-value";

export function PhoneField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const config = field.config as PhoneConfig | undefined;
  const hasError = !!(touched && error?.length);
  const aria = fieldAria(field, hasError);
  const stored = (value as string) ?? "";
  const code = config?.country?.toUpperCase();
  const dial = code ? COUNTRIES.find((c) => c.code === code)?.phone : undefined;

  const common = {
    disabled,
    readOnly: readonly,
    onBlur,
    onFocus,
    autoComplete: "tel",
    type: "tel",
  } as const;

  if (!code || !dial) {
    return (
      <FieldWrapper field={field} error={error} touched={touched}>
        <Input
          {...aria}
          {...common}
          value={stored}
          placeholder={field.placeholder ?? "(555) 123-4567"}
          onChange={(e) => onChange(e.target.value)}
        />
      </FieldWrapper>
    );
  }

  const prefixId = `${field.id}-prefix`;

  return (
    <FieldWrapper field={field} error={error} touched={touched}>
      <InputGroup
        prefixId={prefixId}
        prefix={
          <>
            {/* The dial code is read out; the flag is decoration. */}
            <span aria-hidden="true">{codeToFlag(code)}</span>
            {dial}
          </>
        }
      >
        <Input
          {...aria}
          {...common}
          aria-describedby={[prefixId, aria["aria-describedby"]].filter(Boolean).join(" ")}
          value={splitPhone(stored, dial)}
          placeholder={field.placeholder}
          onChange={(e) => onChange(joinPhone(e.target.value, dial))}
          className={GROUPED_INPUT}
        />
      </InputGroup>
    </FieldWrapper>
  );
}
