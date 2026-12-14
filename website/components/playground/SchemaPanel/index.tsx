import type { FormEngineSchema } from "@squaredr/fieldcraft";
import { CodeBlock } from "../CodeBlock";

type Props = { schema: FormEngineSchema };

export function SchemaPanel({ schema }: Props) {
  return (
    <CodeBlock
      title="Schema"
      sub="What the engine was given. The form is drawn from this alone."
      value={schema}
    />
  );
}
