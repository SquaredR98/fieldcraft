import { compile, firstStepContent, type FormEngineSchema } from "@squaredr/fieldcraft";

export type Size = { raw: number; gz?: number };
export type Sizes = { schema: Size; flow: Size; content: Size; firstStep: Size };

/** Returns the gzipped length of `bytes`. Injected, so tests stay deterministic. */
export type Gzip = (bytes: Uint8Array<ArrayBuffer>) => Promise<number>;

// The browser's own compressor, where it exists. jsdom has CompressionStream
// but no Blob.stream, so both are checked.
const canGzip =
  typeof CompressionStream === "function" &&
  typeof Blob === "function" &&
  typeof Blob.prototype.stream === "function";

export const browserGzip: Gzip | undefined = canGzip
  ? async (bytes) => {
      const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
      return (await new Response(stream).arrayBuffer()).byteLength;
    }
  : undefined;

async function sizeOf(value: unknown, gzip: Gzip | undefined): Promise<Size> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return gzip ? { raw: bytes.length, gz: await gzip(bytes) } : { raw: bytes.length };
}

function add(a: Size, b: Size): Size {
  const gz = a.gz === undefined || b.gz === undefined ? undefined : a.gz + b.gz;
  return gz === undefined ? { raw: a.raw + b.raw } : { raw: a.raw + b.raw, gz };
}

/** Same figures as `pnpm size-report`, computed in the browser for one scenario. */
export async function measureSchema(
  schema: FormEngineSchema,
  gzip: Gzip | undefined,
): Promise<Sizes> {
  const { flow, content } = compile(schema);
  const [whole, flowSize, contentSize, step] = await Promise.all([
    sizeOf(schema, gzip),
    sizeOf(flow, gzip),
    sizeOf(content, gzip),
    sizeOf(firstStepContent(flow, content), gzip),
  ]);
  // The first step is two files, each compressed separately.
  return { schema: whole, flow: flowSize, content: contentSize, firstStep: add(flowSize, step) };
}
