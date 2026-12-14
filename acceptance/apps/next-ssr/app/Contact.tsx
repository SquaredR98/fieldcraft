"use client";

import { use, useState } from "react";
import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { Form, preloadFields } from "@squaredr/fieldcraft/react";

// Fields load on demand; waiting for them here makes the server render the
// real fields, not a skeleton, so the HTML carries the form.
const ready = new Map<string, Promise<void>>();
const preload = (schema: FormEngineSchema) => {
  if (!ready.has(schema.id)) ready.set(schema.id, preloadFields(schema, { layout: "card" }));
  return ready.get(schema.id)!;
};

export function Contact({ schema }: { schema: FormEngineSchema }) {
  use(preload(schema));
  const [result, setResult] = useState<string | null>(null);
  return (
    <>
      <Form schema={schema} telemetry={false} onSubmit={(r) => setResult(JSON.stringify(r.values))} />
      {result && <pre id="result">{result}</pre>}
    </>
  );
}
