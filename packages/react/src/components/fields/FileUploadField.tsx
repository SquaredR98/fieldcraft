import { useRef, useState } from "react";
import type { FileUploadConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { formatFileSize } from "../../utils/format-helpers";
import { cn } from "../../utils/cn";
import { Button } from "../ui/button";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";

type FileEntry = { name: string; size: number; type: string };

export function FileUploadField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const hasError = !!(touched && error?.length);
  const config = field.config as FileUploadConfig | undefined;
  const files = (value as FileEntry[]) ?? [];
  const inputRef = useRef<HTMLInputElement>(null);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const maxFiles = config?.maxFiles ?? 1;
  const maxBytes = config?.maxSizeMb ? config.maxSizeMb * 1024 * 1024 : Infinity;
  const accept = config?.accept?.join(",");

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const allFiles: { entry: FileEntry; file: File }[] = Array.from(fileList).map((f) => ({
      entry: { name: f.name, size: f.size, type: f.type },
      file: f,
    }));

    const accepted: FileEntry[] = [];
    const rejected: string[] = [];

    for (const { entry } of allFiles) {
      if (entry.size > maxBytes) {
        rejected.push(entry.name);
      } else {
        accepted.push(entry);
      }
    }

    if (rejected.length > 0) {
      setSizeError(
        `${rejected.join(", ")} exceeded the ${config!.maxSizeMb}MB limit`,
      );
    } else {
      setSizeError(null);
    }

    if (accepted.length > 0) {
      const merged = [...files, ...accepted].slice(0, maxFiles);
      onChange(merged);
    }
    onBlur();
  };

  const removeFile = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div
        role="group"
        {...groupAria(field, hasError)}
        className={cn(
          "relative z-10 flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-input p-6 transition-colors",
          !disabled && !readonly && "hover:border-ring hover:bg-accent/50",
          (disabled || readonly) && "opacity-50 cursor-not-allowed",
        )}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!disabled && !readonly) handleFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          accept={accept}
          multiple={maxFiles > 1}
          disabled={disabled || readonly}
          onChange={(e) => handleFiles(e.target.files)}
          onFocus={onFocus}
          aria-label={field.label}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || readonly || files.length >= maxFiles}
          onClick={() => inputRef.current?.click()}
        >
          {maxFiles > 1 ? t("file.chooseMany") : t("file.choose")}
        </Button>
        <p className="text-xs text-muted-foreground">
          {t("file.dropHint")}
          {config?.maxSizeMb ? ` ${t("file.maxSize", { max: config.maxSizeMb })}` : ""}
        </p>
      </div>

      {sizeError && (
        <p role="alert" className="text-sm text-destructive mt-1">
          {sizeError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-1 mt-2 list-none p-0 m-0">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 text-sm rounded-md border border-input px-3 py-1.5">
              <span className="flex-1 truncate">{f.name}</span>
              <span className="text-xs text-muted-foreground shrink-0">{formatFileSize(f.size)}</span>
              <button
                type="button"
                className="text-muted-foreground hover:text-destructive transition-colors shrink-0 p-0.5"
                onClick={() => removeFile(i)}
                aria-label={t("file.remove", { name: f.name })}
                disabled={disabled || readonly}
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}
    </FieldWrapper>
  );
}
