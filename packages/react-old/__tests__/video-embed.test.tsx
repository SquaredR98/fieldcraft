import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { VideoField } from "../src/components/fields/VideoField";
import type { FieldProps } from "../src/registry/field-registry";
import type { Question } from "@squaredr/fieldcraft-core";

// Found 2026-12-14: video embeds ran unsandboxed (an embed could navigate the
// page), muted without autoplay built a broken URL, and poster skipped the
// URL check src gets.

function props(config: Record<string, unknown>): FieldProps {
  return {
    field: { id: "v", type: "video", label: "Intro", config: { type: "video", ...config } } as Question,
    value: undefined,
    error: undefined,
    touched: false,
    disabled: false,
    readonly: false,
    onChange: vi.fn(),
    onBlur: vi.fn(),
    onFocus: vi.fn(),
    theme: {},
  } as FieldProps;
}

describe.each([
  ["youtube", "https://www.youtube.com/watch?v=dQw4w9WgXcQ"],
  ["vimeo", "https://vimeo.com/76979871"],
])("a %s embed", (provider, src) => {
  it("is sandboxed: the player runs, the page cannot be navigated", () => {
    render(<VideoField {...props({ provider, src })} />);
    const sandbox = screen.getByTitle("Intro").getAttribute("sandbox") ?? "";
    expect(sandbox).toContain("allow-scripts");
    expect(sandbox).toContain("allow-same-origin");
    expect(sandbox).not.toContain("allow-top-navigation");
  });

  it("builds a valid URL when muted without autoplay", () => {
    render(<VideoField {...props({ provider, src, muted: true })} />);
    const url = new URL(screen.getByTitle("Intro").getAttribute("src") ?? "");
    expect([...url.searchParams.keys()].length).toBe(1);
    expect(url.pathname).not.toContain("&");
  });
});

describe("a direct video", () => {
  it("drops a poster URL that could run script", () => {
    const { container } = render(
      <VideoField {...props({ provider: "url", src: "https://x.test/v.mp4", poster: "javascript:alert(1)" })} />,
    );
    expect(container.querySelector("video")?.getAttribute("poster")).toBeNull();
  });
});
