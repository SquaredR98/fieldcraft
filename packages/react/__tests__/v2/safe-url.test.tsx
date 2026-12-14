import { describe, it, expect, vi, afterEach } from "vitest";
import { act, render } from "@testing-library/react";
import { createEngine, type FormEngineSchema } from "@squaredr/fieldcraft";
import { FormRenderer } from "../../src";
import { safeUrl } from "../../src/utils/safe-url";

// A schema often comes from a database row, so a URL in it is untrusted: it
// must never run script (javascript:, vbscript:, data:text/html…) as a link, a
// redirect or a media source.

describe("safeUrl", () => {
  it("lets ordinary links through", () => {
    for (const url of ["https://example.com/a?b=1", "http://example.com", "/thanks", "thanks", "#top", "mailto:a@b.co", "tel:+441234"]) {
      expect(safeUrl(url, "link")).toBe(url);
    }
  });

  it("refuses script and document URLs, however they are written", () => {
    for (const url of ["javascript:alert(1)", " JavaScript:alert(1)", "java\tscript:alert(1)", "vbscript:x", "data:text/html,<script>alert(1)</script>", "\u0001javascript:alert(1)"]) {
      expect(safeUrl(url, "link")).toBeUndefined();
      expect(safeUrl(url, "media")).toBeUndefined();
    }
  });

  it("lets image data and blob URLs through as media, not as links", () => {
    expect(safeUrl("data:image/png;base64,AAAA", "media")).toBe("data:image/png;base64,AAAA");
    expect(safeUrl("blob:https://example.com/123", "media")).toBe("blob:https://example.com/123");
    expect(safeUrl("data:image/png;base64,AAAA", "link")).toBeUndefined();
  });

  it("returns undefined for missing values", () => {
    expect(safeUrl(undefined, "link")).toBeUndefined();
    expect(safeUrl("", "link")).toBeUndefined();
  });
});

function form(question: Record<string, unknown>): FormEngineSchema {
  return {
    id: "urls",
    version: "1.0.0",
    title: "URLs",
    submitAction: { type: "callback" },
    settings: { displayMode: "classic", showProgress: false, allowDraftSave: false },
    sections: [{ id: "s", title: "S", questions: [question] }],
  } as unknown as FormEngineSchema;
}

afterEach(() => vi.useRealTimers());

describe("schema URLs in the renderer", () => {
  it("an image link with a javascript: URL renders no href", async () => {
    const { container } = render(
      <FormRenderer
        engine={createEngine(
          form({ id: "img", type: "image", label: "Img", config: { type: "image", src: "https://example.com/a.png", alt: "A", link: "javascript:alert(1)" } }),
          { telemetry: false },
        )}
      />,
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(container.innerHTML).not.toContain("javascript:");
  });

  it("the thank-you screen schedules a redirect only for a safe URL", async () => {
    vi.useFakeTimers();
    const timersFor = async (redirectUrl: string) => {
      const view = render(
        <FormRenderer
          engine={createEngine(
            form({ id: "ty", type: "thank-you-screen", label: "Done", config: { type: "thank-you-screen", heading: "Thanks", redirectUrl, redirectDelay: 60 } }),
            { telemetry: false },
          )}
        />,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
      });
      const count = vi.getTimerCount();
      view.unmount();
      vi.clearAllTimers();
      return count;
    };
    const safe = await timersFor("https://example.com/next");
    const unsafe = await timersFor("javascript:alert(1)");
    expect(safe).toBe(unsafe + 1);
  });
});
