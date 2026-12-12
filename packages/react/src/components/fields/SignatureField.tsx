import { useRef, useEffect, useCallback } from "react";
import type { SignatureConfig } from "@squaredr/fieldcraft";
import type { FieldProps } from "../../registry/field-registry";
import { FieldWrapper, groupAria } from "./FieldWrapper";
import { Button } from "../ui/button";
import { useText } from "../../messages/MessagesContext";
import { fieldMessages } from "../../messages/field-messages";

export function SignatureField({ field, value, error, touched, disabled, readonly, onChange, onBlur, onFocus }: FieldProps) {
  const t = useText(fieldMessages);

  const hasError = !!(touched && error?.length);
  const config = field.config as SignatureConfig | undefined;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const width = config?.width ?? 400;
  const height = config?.height ?? 200;

  // Restore signature from data URL
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (!value) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = value as string;
  }, [value, width, height]);

  const startDraw = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      if (disabled || readonly) return;
      drawingRef.current = true;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const rect = canvas.getBoundingClientRect();
      const point = "touches" in e ? e.touches[0] : e;
      ctx.beginPath();
      ctx.moveTo(point.clientX - rect.left, point.clientY - rect.top);
    },
    [disabled, readonly],
  );

  const draw = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
      if (!drawingRef.current || disabled || readonly) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const rect = canvas.getBoundingClientRect();
      const point = "touches" in e ? e.touches[0] : e;
      ctx.strokeStyle = config?.penColor ?? "#000000";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineTo(point.clientX - rect.left, point.clientY - rect.top);
      ctx.stroke();
    },
    [config?.penColor, disabled, readonly],
  );

  const endDraw = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    onChange(canvas.toDataURL("image/png"));
    onBlur();
  }, [onChange, onBlur]);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    onChange(undefined);
  }, [width, height, onChange]);

  return (
    <FieldWrapper field={field} error={error} touched={touched} composite>
      <div className="flex flex-col gap-2" role="group" {...groupAria(field, hasError)}>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          className={`rounded-md border border-input touch-none ${disabled || readonly ? "cursor-not-allowed opacity-50" : "cursor-crosshair"}`}
          style={{ backgroundColor: config?.backgroundColor ?? "#ffffff" }}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
          onFocus={onFocus}
          aria-label={t("signature.pad", { label: field.label })}
        />
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="self-end text-xs text-muted-foreground hover:text-foreground"
          onClick={clear}
          disabled={disabled || readonly}
        >
          {t("signature.clear")}
        </Button>
      </div>
    </FieldWrapper>
  );
}
