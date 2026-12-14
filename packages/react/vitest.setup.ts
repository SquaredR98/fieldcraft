import "@testing-library/jest-dom/vitest";

// Mock ResizeObserver for Radix UI and slider components in JSDOM
class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

// Mock IntersectionObserver
class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;

// Browser stubs only where there is a browser: server-rendering tests run in
// the node environment (`// @vitest-environment node`).
const browser = typeof window !== "undefined";

// Mock matchMedia
if (browser) Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// Field components load on demand (REACT-17). Load them all up front so tests
// render synchronously, as an app does after preloadFields(). The lazy path
// itself is covered by __tests__/v2/lazy-fields.test.tsx, which starts cold.
import { preloadFields } from "./src/registry/lazy-fields";
await preloadFields("all");

// Drafts save themselves in a browser (2.0); start every test without one, so
// a draft from an earlier test never opens a "Resume?" prompt in the next.
import { beforeEach } from "vitest";
beforeEach(() => {
  if (browser) localStorage.clear();
});
