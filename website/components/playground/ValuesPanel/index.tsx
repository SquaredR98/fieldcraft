"use client";

import type { FormEngine, FormResponse } from "@squaredr/fieldcraft";
import { useEngineState } from "@/hooks/playground/useEngineState";
import { heldValues } from "@/utils/playground/held";
import { CodeBlock } from "../CodeBlock";
import "./styles.css";

type Props = { engine: FormEngine; sent: FormResponse | null };

export function ValuesPanel({ engine, sent }: Props) {
  const state = useEngineState(engine);
  const held = heldValues(state);

  return (
    <div className="fc-pg-values">
      {sent && (
        <CodeBlock
          title="Sent"
          sub="The payload onSubmit received: answers on the final path only."
          value={sent.values}
          tone="sent"
        />
      )}
      <CodeBlock
        title="Active answers"
        sub="activeValues: what conditions, calculations and checks read."
        value={state.activeValues}
      />
      {Object.keys(held).length > 0 && (
        <CodeBlock
          title="Held, not sent"
          sub="Answers to questions an answer hid. Change it back and they return."
          value={held}
          tone="held"
        />
      )}
    </div>
  );
}
