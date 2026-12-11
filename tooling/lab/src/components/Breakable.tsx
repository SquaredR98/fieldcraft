import { Fragment } from "react";

/**
 * Break opportunities after a separator (a comma by default), so long values
 * wrap between entries, not mid-word. The text itself is unchanged.
 */
export function Breakable({ text, at = "," }: { text: string; at?: string }) {
  const parts = text.split(at);
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && (
            <>
              {at}
              <wbr />
            </>
          )}
        </Fragment>
      ))}
    </>
  );
}
