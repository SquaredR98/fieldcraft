// Sends one real, signed telemetry event from the built engine to a local
// copy of the site, instead of production. Checks /api/telemetry and the
// GA4 forwarding end to end on your machine.
//
//   pnpm --filter @squaredr/fieldcraft build      (once: needs dist/)
//   node scripts/telemetry-check.mjs              (dev server on :3000)
//   node scripts/telemetry-check.mjs http://localhost:3001

const target = process.argv[2] || "http://localhost:3000";
const realFetch = globalThis.fetch;
// The engine always sends to production; point that one request at `target`.
globalThis.fetch = (url, init) =>
  realFetch(String(url).replace("https://fieldcraft.squaredr.tech", target), init).then(
    async (res) => {
      console.log(`endpoint answered ${res.status}: ${await res.clone().text()}`);
      return res;
    },
    (error) => {
      console.error(`could not reach ${target}: ${error.message}`);
      throw error;
    },
  );

process.env.FIELDCRAFT_TELEMETRY_ENABLED = "true";
const { createEngine } = await import(
  new URL("../../packages/fieldcraft/dist/index.mjs", import.meta.url).href
);

// A new schema id each run: the engine sends once per schema per process.
createEngine({
  id: `telemetry-check-${Date.now()}`,
  version: "1.0.0",
  title: "Telemetry check",
  submitAction: { type: "callback" },
  sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: "Q" }] }],
});
