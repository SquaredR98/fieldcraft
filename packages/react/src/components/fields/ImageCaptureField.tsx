import { useRef, useState } from "react";
import type { ImageCaptureConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { Button } from "../ui/button";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";
import { safeUrl } from "../../utils/safe-url";

export function ImageCaptureField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const hasError = !!(touched && error?.length);
  const config = field.config as ImageCaptureConfig | undefined;
  const inputRef = useRef<HTMLInputElement>(null);
  const imageUrl = value as string | undefined;
  const allowGallery = config?.allowGallery !== false;
  const [sizeError, setSizeError] = useState<string | null>(null);

  const handleFile = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    const maxSizeMb = config?.maxSizeMb;
    if (maxSizeMb && maxSizeMb > 0 && file.size > maxSizeMb * 1024 * 1024) {
      setSizeError(t("image.tooLarge", { max: maxSizeMb }));
      return;
    }
    setSizeError(null);
    const reader = new FileReader();
    reader.onload = () => {
      onChange(reader.result as string);
      onBlur();
    };
    reader.readAsDataURL(file);
  };

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div className="flex flex-col gap-3" role="group" {...groupAria(field, hasError)}>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture={allowGallery ? undefined : (config?.camera === "front" ? "user" : "environment")}
          className="sr-only"
          disabled={disabled || readonly}
          onChange={(e) => handleFile(e.target.files)}
          onFocus={onFocus}
          aria-label={field.label}
        />

        {imageUrl ? (
          <div className="flex flex-col gap-2">
            <img src={safeUrl(imageUrl, "media")} alt="Captured" className="max-w-full rounded-md border border-input" />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange(undefined)}
              disabled={disabled || readonly}
            >
              {t("image.remove")}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || readonly}
          >
            {allowGallery ? t("image.takeOrChoose") : t("image.takePhoto")}
          </Button>
        )}
        {sizeError && (
          <p className="text-xs text-destructive">{sizeError}</p>
        )}
      </div>
    </FieldWrapper>
  );
}
