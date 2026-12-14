// @vitest-environment node
import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import type { FormEngineSchema } from "@squaredr/fieldcraft-core";
import { FormEngineRenderer } from "../src/components/FormEngineRenderer";

// DOMPurify has no sanitize without a DOM: markdown must still server-render
// (1.15.0), and a javascript: link must not appear.

describe("markdown on the server", () => {
  it("renders a markdown label and drops a javascript: link", () => {
    const schema = {
      id: "m",
      version: "1.0.0",
      title: "M",
      submitAction: { type: "callback" },
      settings: { displayMode: "classic", showProgress: false },
      sections: [
        {
          id: "s",
          title: "S",
          questions: [
            { id: "n", type: "short_text", label: "Your **name** [x](javascript:alert(1))", labelFormat: "markdown" },
            { id: "r", type: "rich-text", label: "R", config: { type: "rich-text", format: "html", content: "<img src=x onerror=alert(1)>" } },
          ],
        },
      ],
    } as unknown as FormEngineSchema;
    const html = renderToString(createElement(FormEngineRenderer, { schema, onSubmit: () => {} }));
    expect(html).toContain("<strong>name</strong>");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("onerror");
  });
});
