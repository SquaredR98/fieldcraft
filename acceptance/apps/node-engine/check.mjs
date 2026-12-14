// Runtime checks for an engine-only install. Prints one line per check.
import assert from "node:assert/strict";
import { createEngine, compile, validateSchema } from "@squaredr/fieldcraft";
import { createFlowEngine } from "@squaredr/fieldcraft/lean";
import { ADDRESS_FORMATS, COUNTRIES } from "@squaredr/fieldcraft/data";
import { allTemplates } from "@squaredr/fieldcraft/templates";
import { createWebhookAdapter } from "@squaredr/fieldcraft/adapters/webhook";
import { scenarios, runScenarioAsync } from "./scenarios.mjs";

let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}: ${error?.message ?? error}`);
  }
}

await check("an engine-only install has no React", async () => {
  await assert.rejects(import("react"), "react should not be installed");
});

await check("every scenario passes on the packed engine", async () => {
  // Draft scenarios save to localStorage, which Node does not have.
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, String(v)),
    removeItem: (k) => void store.delete(k),
    clear: () => store.clear(),
    key: (i) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  const factory = (schema, options) => createEngine(schema, { telemetry: false, ...options });
  const bad = [];
  for (const scenario of scenarios) {
    const run = await runScenarioAsync(scenario, factory);
    if (!run.passed) bad.push(scenario.id);
  }
  assert.deepEqual(bad, [], `failing: ${bad.join(", ")}`);
  assert.ok(scenarios.length > 0);
});

await check("every template validates and runs", () => {
  assert.equal(allTemplates.length, 16);
  for (const t of allTemplates) {
    const engine = createEngine(validateSchema(t.schema), { telemetry: false });
    assert.ok(engine.getState().footprint !== undefined, t.meta.id);
  }
});

await check("reference data is there", () => {
  assert.equal(COUNTRIES.find((c) => c.code === "IN")?.phone, "+91");
  assert.equal(ADDRESS_FORMATS.IN.labels.zip, "pin");
});

await check("the webhook adapter delivers a response", async () => {
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body) });
    return new Response("{}", { status: 200 });
  };
  const schema = {
    id: "hook",
    version: "1.0.0",
    title: "Hook",
    submitAction: { type: "callback" },
    sections: [{ id: "s", title: "S", questions: [{ id: "email", type: "email", label: "Email", required: true }] }],
  };
  const engine = createEngine(schema, {
    telemetry: false,
    adapters: [createWebhookAdapter({ url: "https://example.com/hook", secret: "s" })],
  });
  engine.setValue("email", "ada@example.com");
  const result = await engine.submit();
  assert.equal(result.success, true, JSON.stringify(result));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://example.com/hook");
  assert.match(JSON.stringify(sent[0].body), /ada@example\.com/);
});

await check("a compiled form runs on the lean engine", () => {
  const { flow, content } = compile(allTemplates[0].schema);
  const lean = createFlowEngine({ flow, content }, { telemetry: false });
  assert.ok(lean.getState().currentSectionId);
});

console.log(failed ? `${failed} check(s) failed` : "all checks passed");
process.exit(failed ? 1 : 0);
