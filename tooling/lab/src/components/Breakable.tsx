import { Fragment } from "react";

/** Break opportunities after commas, so long values wrap between entries, not mid-word. */
export function Breakable({ text }: { text: string }) {
  const parts = text.split(",");
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {part}
          {i < parts.length - 1 && (
            <>
              ,<wbr />
            </>
          )}
        </Fragment>
      ))}
    </>
  );
}
