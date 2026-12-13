import type { ReactNode } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "../utils/cn";
import { useText } from "../messages/MessagesContext";

export type FormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The dialog's accessible name. */
  title: string;
  description?: string;
  /** `center`: a modal; `right`: a drawer from the right edge. */
  side?: "center" | "right";
  /** The close button's label; defaults to the `dialog.close` message. */
  closeLabel?: string;
  className?: string;
  /**
   * Where the dialog is rendered (default: the end of the page). Pass an
   * element inside your themed area when your theme's CSS variables are
   * scoped to it rather than set on the page.
   */
  container?: HTMLElement | null;
  /** The form, usually `<FormRenderer layout="dialog" />`. */
  children: ReactNode;
};

/**
 * A modal or drawer for a form, with focus kept inside, Escape and a close
 * button. Bringing your own dialog instead? Use `layout="dialog"` inside it.
 */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  side = "center",
  closeLabel,
  className,
  container,
  children,
}: FormDialogProps) {
  const t = useText();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal container={container ?? undefined}>
        <DialogPrimitive.Overlay className="fc-dialog__overlay" />
        <DialogPrimitive.Content
          className={cn("fc-dialog", className)}
          data-side={side}
          onOpenAutoFocus={(event) => {
            // The first field, not the close button; the dialog itself while fields load.
            event.preventDefault();
            const content = event.currentTarget as HTMLElement;
            const first = content.querySelector<HTMLElement>(
              "form input:not([type='hidden']), form textarea, form select",
            );
            (first ?? content).focus();
          }}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="sr-only">{description}</DialogPrimitive.Description>}
          <DialogPrimitive.Close className="fc-dialog__close" aria-label={closeLabel ?? t("dialog.close")}>
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </DialogPrimitive.Close>
          <div className="fc-dialog__body">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
