import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import type { FormEngineSchema } from "@squaredr/fieldcraft-core";
import { FormEngineRenderer } from "../src/components/FormEngineRenderer";
import { safeUrl } from "../src/utils/safe-url";

// A schema URL is untrusted: it must never run script as a link, a redirect or
// a media source (1.15.0).

describe("safeUrl", () => {
  it("allows ordinary links and refuses script URLs however written", () => {
    expect(safeUrl("https://example.com", "link")).toBe("https://example.com");
    expect(safeUrl("/thanks", "link")).toBe("/thanks");
    for (const url of ["javascript:alert(1)", " JavaScript:alert(1)", "java\tscript:alert(1)", "data:text/html,x"]) {
      expect(safeUrl(url, "link")).toBeUndefined();
    }
    expect(safeUrl("data:image/png;base64,AA", "media")).toBe("data:image/png;base64,AA");
  });
});

describe("schema URLs in the renderer", () => {
  it("an image link with a javascript: URL renders no href", () => {
    const schema = {
      id: "u",
      version: "1.0.0",
      title: "U",
      submitAction: { type: "callback" },
      settings: { displayMode: "classic", showProgress: false },
      sections: [
        {
          id: "s",
          title: "S",
          questions: [
            { id: "img", type: "image", label: "Img", config: { type: "image", src: "https://example.com/a.png", alt: "A", link: "javascript:alert(1)" } },
          ],
        },
      ],
    } as unknown as FormEngineSchema;
    const { container } = render(<FormEngineRenderer schema={schema} onSubmit={() => {}} />);
    expect(container.innerHTML).not.toContain("javascript:");
  });
});
