import { describe, it, expect } from "vitest";
import { allTemplates } from "@squaredr/fieldcraft-templates";
import type { FormEngineSchema } from "../src";
import { compile, expand } from "../src/flow";

// TEXT_ = readable text (content). SECRET_ = never in the flow map or content.
const transform = (raw: Record<string, string>) => raw;

const configs = {
  id: "configs",
  version: "1.0.0",
  title: "TEXT_title",
  submitAction: {
    type: "http",
    url: "SECRET_submit_url",
    method: "PUT",
    headers: { Authorization: "SECRET_submit_header" },
  },
  settings: {
    displayMode: "stepped",
    allowDraftSave: true,
    draftTtlHours: 48,
    showProgress: true,
    locale: "TEXT_locale",
    serverUrl: "SECRET_server_url",
    prefill: { source: "url", paramPrefix: "fc_", transform },
    submitButton: { label: "TEXT_submit" },
    navigation: { allowSkip: true, nextLabel: "TEXT_next" },
  },
  sections: [
    {
      id: "s",
      title: "TEXT_section",
      questions: [
        {
          id: "n",
          type: "number",
          label: "TEXT_n",
          config: { type: "number", min: 1, max: 9, prefix: "TEXT_prefix" },
        },
        {
          id: "lk",
          type: "likert",
          label: "TEXT_lk",
          config: { type: "likert", labels: ["TEXT_l1", "TEXT_l2", "TEXT_l3"] },
        },
        {
          id: "mx",
          type: "matrix",
          label: "TEXT_mx",
          config: {
            type: "matrix",
            rows: [{ value: "r1", label: "TEXT_row" }],
            columns: [
              { value: "c1", label: "TEXT_col" },
              { value: "c2", label: "TEXT_col2" },
            ],
            required: "all",
          },
        },
        {
          id: "rk",
          type: "ranking",
          label: "TEXT_rk",
          options: [{ value: "a", label: "TEXT_rank_option" }],
          config: { type: "ranking", items: [{ value: "a", label: "TEXT_item" }] },
        },
        {
          id: "sc",
          type: "scoring",
          label: "TEXT_sc",
          config: {
            type: "scoring",
            options: [{ value: "y", label: "TEXT_opt", score: 3 }],
            showScore: true,
            scoreRanges: [
              {
                min: 0,
                max: 4,
                label: "TEXT_band",
                color: "TEXT_color",
                description: "TEXT_band_desc",
              },
            ],
          },
        },
        {
          id: "ca",
          type: "calculated",
          label: "TEXT_ca",
          config: { type: "calculated", expression: "{n} * 2", prefix: "TEXT_ca_prefix" },
        },
        {
          id: "rp",
          type: "repeater",
          label: "TEXT_rp",
          config: {
            type: "repeater",
            minEntries: 1,
            addLabel: "TEXT_add",
            fields: [
              {
                id: "rp_name",
                type: "short_text",
                label: "TEXT_nested",
                required: true,
                config: { type: "short_text", maxLength: 40 },
              },
              {
                id: "rp_doc",
                type: "file_upload",
                label: "TEXT_nested_file",
                config: {
                  type: "file_upload",
                  maxFiles: 2,
                  headers: { "X-Key": "SECRET_nested_header" },
                },
              },
            ],
          },
        },
        {
          id: "ad",
          type: "address",
          label: "TEXT_ad",
          config: {
            type: "address",
            apiKey: "SECRET_address_key",
            fields: ["street", "zip"],
            provider: "google",
          },
        },
        {
          id: "fu",
          type: "file_upload",
          label: "TEXT_fu",
          config: {
            type: "file_upload",
            maxSizeMb: 5,
            uploadUrl: "SECRET_upload_url",
            publicKey: "SECRET_upload_key",
            headers: { "X-Upload": "SECRET_upload_header" },
          },
        },
        {
          id: "pa",
          type: "payment",
          label: "TEXT_pa",
          config: {
            type: "payment",
            amountField: "n",
            currency: "usd",
            publicKey: "SECRET_pay_key",
            serverUrl: "SECRET_pay_url",
            description: "TEXT_pay_desc",
          },
        },
        {
          id: "ap",
          type: "appointment",
          label: "TEXT_ap",
          config: {
            type: "appointment",
            duration: 30,
            slotsUrl: "SECRET_slots_url",
            embedUrl: "SECRET_embed_url",
          },
        },
      ],
    },
  ],
} as unknown as FormEngineSchema;

const { flow, content, runtime } = compile(configs);
const flowJson = JSON.stringify(flow);
const contentJson = JSON.stringify(content);
const g = (id: string) => flow.q[flow.k.indexOf(id) - 1].g as Record<string, unknown>;

describe("config split", () => {
  it("round-trips exactly, runtime included", () => {
    expect(expand(flow, content, runtime)).toEqual(configs);
  });

  it("keeps all readable text out of the flow map", () => {
    expect(flowJson).not.toMatch(/TEXT_/);
  });

  it("moves logic config into the flow map", () => {
    expect(g("n")).toEqual({ type: "number", min: 1, max: 9 });
    expect(g("ca")).toEqual({ type: "calculated", expression: "{n} * 2" });
    expect(g("ad")).toEqual({ type: "address", fields: ["street", "zip"] });
    expect(g("pa")).toEqual({ type: "payment", amountField: "n", currency: "usd" });
  });

  it("splits item arrays: values and scores in the flow map, labels in content", () => {
    expect(g("mx")).toEqual({
      type: "matrix",
      required: "all",
      rows: [{ value: "r1" }],
      columns: [{ value: "c1" }, { value: "c2" }],
    });
    expect(g("rk")).toEqual({ type: "ranking", items: [{ value: "a" }] });
    expect(g("sc")).toEqual({
      type: "scoring",
      options: [{ value: "y", score: 3 }],
      scoreRanges: [{ min: 0, max: 4 }],
    });
  });

  it("keeps a likert scale's size as logic and its labels as content", () => {
    expect(g("lk")).toEqual({ type: "likert", labels: 3 });
  });

  it("compiles repeater fields recursively, with the same rules", () => {
    const fields = g("rp").fields as { t: string; r?: number; g?: unknown }[];
    expect(g("rp").minEntries).toBe(1);
    expect(fields.map((f) => f.t)).toEqual(["st", "fu"]);
    expect(fields[0]).toMatchObject({ r: 1, g: { maxLength: 40 } });
  });

  it("moves logic settings into the flow map and presentation into content", () => {
    expect(flow.st).toEqual({
      displayMode: "stepped",
      allowDraftSave: true,
      draftTtlHours: 48,
      prefill: { source: "url", paramPrefix: "fc_" },
      navigation: { allowSkip: true },
    });
    expect(flow.sa).toBe("http");
  });
});

describe("never shipped", () => {
  it("puts no secret, endpoint or function in the flow map or content", () => {
    expect(flowJson).not.toMatch(/SECRET_/);
    expect(contentJson).not.toMatch(/SECRET_/);
    expect(contentJson).not.toContain("transform");
  });

  it("holds all of it in runtime, which the host supplies", () => {
    const rt = JSON.stringify(runtime);
    for (const s of [
      "submit_url",
      "submit_header",
      "server_url",
      "address_key",
      "upload_url",
      "upload_key",
      "upload_header",
      "pay_key",
      "pay_url",
      "slots_url",
      "embed_url",
      "nested_header",
    ]) {
      expect(rt).toContain(`SECRET_${s}`);
    }
    expect((runtime.root.settings as { prefill: { transform: unknown } }).prefill.transform).toBe(
      transform,
    );
  });

  it("expands without runtime, leaving only the runtime fields out", () => {
    const lean = expand(flow, content) as unknown as {
      submitAction: Record<string, unknown>;
      settings: Record<string, unknown>;
    };

    expect(lean.submitAction).toEqual({ type: "http" });
    expect(lean.settings.serverUrl).toBeUndefined();
    expect(JSON.stringify(lean)).not.toMatch(/SECRET_/);
  });
});

describe("1.x templates", () => {
  // Readable text found anywhere in a template must not reach its flow map,
  // unless the same string is also a logic value (an id or option value).
  const TEXT_KEYS = new Set([
    "label",
    "helpText",
    "placeholder",
    "title",
    "description",
    "message",
    "text",
    "content",
    "heading",
    "buttonText",
    "checkboxLabel",
  ]);

  function texts(node: unknown, out: Set<string>): Set<string> {
    if (Array.isArray(node)) {
      node.forEach((n) => texts(n, out));
    } else if (node && typeof node === "object") {
      for (const [key, value] of Object.entries(node)) {
        if (TEXT_KEYS.has(key) && typeof value === "string" && value.length > 3) {
          out.add(value);
        } else {
          texts(value, out);
        }
      }
    }
    return out;
  }

  it.each(allTemplates.map((t) => [t.schema.id, t.schema] as const))(
    "%s leaks no text into its flow map",
    (_id, schema) => {
      const compiled = compile(schema);
      const strings = new Set<string>();
      JSON.parse(
        JSON.stringify(compiled.flow),
        (_k, v) => (typeof v === "string" && strings.add(v), v),
      );
      const leaked = [...texts(schema, new Set())].filter((t) => strings.has(t));

      expect(leaked).toEqual([]);
    },
  );
});
