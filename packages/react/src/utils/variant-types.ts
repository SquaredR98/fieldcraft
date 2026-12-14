// Our own spellings of clsx's and cva's types. The libraries are bundled, not
// installed by users, so public declarations must not import their types.

/** What cn() accepts: clsx's ClassValue. */
export type ClassValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | ClassValue[]
  | Record<string, unknown>;

/** A cva variant function, typed by its variant props. */
export type VariantFunction<P> = (props?: P & { className?: string }) => string;
