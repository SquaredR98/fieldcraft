import * as React from "react"
import { cn } from "../../utils/cn"

/**
 * An input with a prefix inside its border. The group draws the border and
 * the focus ring; the input inside is borderless. Give the prefix an id and
 * add it to the input's aria-describedby, so it is announced with the field.
 */
export function InputGroup({
  prefix,
  prefixId,
  children,
}: {
  prefix: React.ReactNode
  prefixId: string
  children: React.ReactNode
}) {
  return (
    <div
      data-slot="input-group"
      className={cn(
        "flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-md border border-input bg-[var(--input-background,transparent)] shadow-xs transition-[color,box-shadow]",
        "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        "has-[[aria-invalid=true]]:border-destructive",
      )}
    >
      <span
        id={prefixId}
        data-slot="input-group-prefix"
        className="flex shrink-0 items-center gap-1.5 border-r border-input bg-muted/60 px-3 text-sm text-muted-foreground select-none"
      >
        {prefix}
      </span>
      {children}
    </div>
  )
}

/** Classes that make an <Input> sit flush inside an InputGroup. */
export const GROUPED_INPUT =
  "h-full rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 aria-invalid:ring-0"
