import { describe, it, expect, afterEach } from "vitest";
import { track } from "../../../utils/analytics/track";
import { enquiryKind } from "../../../utils/analytics/enquiry-kind";

// Site events go to Google Tag Manager's data layer; GTM applies the
// visitor's consent choice before anything reaches Google Analytics.

const g = globalThis as { window?: { dataLayer?: unknown[] } };

afterEach(() => {
  delete g.window;
});

describe("track", () => {
  it("pushes the event and its parameters to the data layer", () => {
    g.window = { dataLayer: [] };
    track({ name: "copy_code", label: "schemas/contact-form.ts" });
    expect(g.window.dataLayer).toEqual([{ event: "copy_code", label: "schemas/contact-form.ts" }]);
  });

  it("does nothing on the server", () => {
    expect(() => track({ name: "copy_install", command: "npm i x" })).not.toThrow();
  });

  it("does nothing when there is no data layer", () => {
    g.window = {};
    track({ name: "copy_install", command: "npm i x" });
    expect(g.window.dataLayer).toBeUndefined();
  });
});

describe("enquiryKind", () => {
  it.each(["intake", "application", "onboarding", "other"])("passes the option %s", (kind) => {
    expect(enquiryKind(kind)).toBe(kind);
  });

  it("never passes free text on: anything else is 'other'", () => {
    expect(enquiryKind("ada@example.com")).toBe("other");
    expect(enquiryKind(undefined)).toBe("other");
  });
});
