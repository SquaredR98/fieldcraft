import type { PageBreakConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";

export function PageBreakField({ field, value: _value, error: _error, touched: _touched, disabled: _disabled, readonly: _readonly, onChange: _onChange, onBlur: _onBlur, onFocus: _onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const config = field.config as PageBreakConfig | undefined;
  const label = config?.label ?? field.label;

  return (
    <div className="fc-page-break" role="separator" aria-label={label || t("pageBreak.label")}>
      <div className="fc-page-break__line flex items-center gap-3 my-4">
        <hr className="fc-page-break__rule flex-1 border-border" />
        {label && (
          <span className="fc-page-break__label text-xs text-muted-foreground uppercase tracking-wider font-medium">
            {label}
          </span>
        )}
        <hr className="fc-page-break__rule flex-1 border-border" />
      </div>
    </div>
  );
}
