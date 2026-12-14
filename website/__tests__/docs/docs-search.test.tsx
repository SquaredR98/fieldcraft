import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

// The docs search box: it opens, searches the version being read, and moves
// through results with the keyboard. Found 2026-12-14: the box was a
// placeholder that did nothing.

const push = vi.fn();
const setSearch = vi.fn();
let lastOptions: { client: { tag?: string } } | undefined;
let data: unknown = undefined;

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("fumadocs-core/search/client/fetch", () => ({
  fetchClient: (options: { tag?: string }) => options,
}));
vi.mock("fumadocs-core/search/client", () => ({
  useDocsSearch: (options: { client: { tag?: string } }) => {
    lastOptions = options;
    return { search: "cond", setSearch, query: { isLoading: false, data } };
  },
}));

const { DocsSearch } = await import("@/components/docs/DocsSearch");
const { openDocsSearch } = await import("@/utils/docs/open-search");

const results = [
  { id: "/docs/a", type: "page", content: "Conditional logic", url: "/docs/a" },
  { id: "/docs/a-1", type: "text", content: "Show a field with <mark>cond</mark>itions", url: "/docs/a#show" },
  { id: "/docs/b", type: "page", content: "Validation", url: "/docs/b" },
];

beforeEach(() => {
  push.mockReset();
  setSearch.mockReset();
  data = results;
});

const dialog = () => screen.queryByRole("dialog");

describe("DocsSearch", () => {
  it("opens from the box and searches the version being read", () => {
    render(<DocsSearch tag="v2" />);
    expect(dialog()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /search docs/i }));
    expect(dialog()).not.toBeNull();
    expect(lastOptions?.client.tag).toBe("v2");
  });

  it("opens with Cmd/Ctrl+K and with /, but not / while typing in a field", () => {
    render(
      <>
        <input aria-label="other" />
        <DocsSearch tag="v1" />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText("other"), { key: "/" });
    expect(dialog()).toBeNull();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(dialog()).not.toBeNull();
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(dialog()).toBeNull();
    fireEvent.keyDown(document, { key: "/" });
    expect(dialog()).not.toBeNull();
  });

  it("opens from elsewhere on the page (the mobile button)", () => {
    render(<DocsSearch tag="v2" />);
    act(() => openDocsSearch());
    expect(dialog()).not.toBeNull();
  });

  it("passes typing to the search and shows highlighted results as links", () => {
    render(<DocsSearch tag="v2" />);
    fireEvent.click(screen.getByRole("button", { name: /search docs/i }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "condition" } });
    expect(setSearch).toHaveBeenCalledWith("condition");
    expect(screen.getByRole("link", { name: /Conditional logic/ })).toHaveAttribute("href", "/docs/a");
    expect(document.querySelector("mark")?.textContent).toBe("cond");
  });

  it("moves with the arrow keys and opens the result with Enter", () => {
    render(<DocsSearch tag="v2" />);
    fireEvent.click(screen.getByRole("button", { name: /search docs/i }));
    const box = screen.getByRole("searchbox");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/docs/a#show");
    expect(dialog()).toBeNull();
  });

  it("says so when nothing matches", () => {
    data = "empty";
    render(<DocsSearch tag="v2" />);
    fireEvent.click(screen.getByRole("button", { name: /search docs/i }));
    expect(screen.getByText(/no results/i)).toBeInTheDocument();
  });
});
