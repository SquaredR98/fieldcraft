// @vitest-environment node
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer, preloadFields } from "../../src";

// Markdown must render on the server (DOMPurify has no sanitize without a DOM),
// links must never carry javascript:, and an answer inserted into rich text
// must stay text.

function form(questions: unknown[], initialValues: Record<string, unknown> = {}) {
  const schema = {
    id: "md",
    version: "1.0.0",
    title: "M",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", showProgress: false, allowDraftSave: false },
    sections: [{ id: "s", title: "S", questions }],
  } as unknown as FormEngineSchema;
  return { schema, engine: createEngine(schema, { telemetry: false, initialValues }) };
}

async function ssr(questions: unknown[], initialValues?: Record<string, unknown>) {
  const { schema, engine } = form(questions, initialValues);
  await preloadFields(schema);
  return renderToString(createElement(FormRenderer, { engine }));
}

describe("markdown on the server", () => {
  it("a markdown label renders instead of throwing", async () => {
    const html = await ssr([{ id: "n", type: "short_text", label: "Your **name**", labelFormat: "markdown" }]);
    expect(html).toContain("<strong>name</strong>");
  });

  it("a markdown rich-text block renders instead of throwing", async () => {
    const html = await ssr([
      { id: "r", type: "rich-text", label: "R", config: { type: "rich-text", format: "markdown", content: "## Hello\n**bold**" } },
    ]);
    expect(html).toContain("<strong>bold</strong>");
  });

  it("markdown links keep http(s) and drop javascript:, even without DOMPurify", async () => {
    const html = await ssr([
      {
        id: "r",
        type: "rich-text",
        label: "R",
        config: { type: "rich-text", format: "markdown", content: "[ok](https://example.com) [bad](javascript:alert(1))" },
      },
      { id: "n", type: "short_text", label: "[bad](javascript:alert(1))", labelFormat: "markdown" },
    ]);
    expect(html).toContain('href="https://example.com"');
    expect(html).not.toContain("javascript:");
  });

  it("an answer inserted into markdown rich text stays text", async () => {
    const html = await ssr(
      [
        { id: "name", type: "short_text", label: "Name" },
        {
          id: "r",
          type: "rich-text",
          label: "R",
          config: { type: "rich-text", format: "markdown", content: "Hello {{name}}" },
        },
      ],
      { name: '<a href="https://evil.example" style="position:fixed;inset:0">x</a>' },
    );
    expect(html).not.toContain('<a href="https://evil.example"');
    expect(html).toContain("&lt;a href=");
  });

  it("raw html rich text renders nothing on the server (it is sanitised in the browser)", async () => {
    const html = await ssr([
      { id: "r", type: "rich-text", label: "R", config: { type: "rich-text", format: "html", content: "<p>Hi</p><img src=x onerror=alert(1)>" } },
    ]);
    expect(html).not.toContain("onerror");
  });
});
