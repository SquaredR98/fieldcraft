import { describe, it, expect, vi, beforeEach } from "vitest";

// The telemetry endpoint end to end: the engine sends a real signed event,
// the route answers at once, and the forwarding to GA4 runs in after(), so
// a serverless host keeps the function alive for it rather than dropping it.

const later: (() => unknown)[] = [];
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: (task: () => unknown) => later.push(task) };
});

const { POST } = await import("../../app/api/telemetry/route");
const { collectTelemetryData, sendTelemetryEvent } = await import(
  "../../../packages/fieldcraft/src/engine/telemetry"
);
const { NextRequest } = await import("next/server");

/** What the engine sends: its real body and signed headers. */
async function engineRequest(schemaId: string) {
  const sent = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", sent);
  vi.spyOn(console, "log").mockImplementation(() => {});
  const event = collectTelemetryData({
    id: schemaId,
    version: "1",
    title: "T",
    submitAction: { type: "callback" },
    sections: [{ id: "s", title: "S", questions: [{ id: "q", type: "short_text", label: "Q" }] }],
  } as never);
  sendTelemetryEvent(event);
  const [url, init] = sent.mock.calls[0] as [string, RequestInit];
  return new NextRequest(url, init as never);
}

beforeEach(() => {
  later.length = 0;
  vi.restoreAllMocks();
  vi.stubEnv("GA4_MEASUREMENT_ID", "G-TEST");
  vi.stubEnv("GA4_API_SECRET", "secret");
});

describe("POST /api/telemetry", () => {
  it("answers first and forwards to GA4 in after()", async () => {
    const request = await engineRequest(`route-${Date.now()}`);
    const ga = vi.fn().mockResolvedValue({ ok: true, status: 204, json: async () => ({}) });
    vi.stubGlobal("fetch", ga);

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(ga).not.toHaveBeenCalled();
    expect(later).toHaveLength(1);

    await later[0]!();
    expect(ga.mock.calls[0]?.[0]).toContain("https://www.google-analytics.com/mp/collect?");
  });

  it("refuses a body far larger than any event, without reading it as one", async () => {
    const request = await engineRequest(`big-${Date.now()}`);
    const big = new NextRequest(request.url, {
      method: "POST",
      headers: request.headers,
      body: "x".repeat(20_000),
    });
    const response = await POST(big);
    expect(response.status).toBe(413);
    expect(later).toHaveLength(0);
  });

  it("refuses a request without a fresh timestamp before reading its body", async () => {
    const request = new NextRequest("https://x.test/api/telemetry", {
      method: "POST",
      body: "{}",
    });
    const text = vi.spyOn(request, "text");
    const response = await POST(request);
    expect(response.status).toBe(401);
    expect(text).not.toHaveBeenCalled();
  });

  it("forwards a replayed request only once", async () => {
    const request = await engineRequest(`replay-${Date.now()}`);
    const body = await request.clone().text();
    const again = () =>
      new NextRequest(request.url, { method: "POST", headers: request.headers, body });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 204, json: async () => ({}) }));

    expect((await POST(again())).status).toBe(200);
    expect((await POST(again())).status).toBe(200);
    expect(later).toHaveLength(1);
  });

  it("caps how long the function may run", async () => {
    const route = await import("../../app/api/telemetry/route");
    expect(route.maxDuration).toBeLessThanOrEqual(10);
  });

  it("forwards nothing for a request with a bad signature", async () => {
    const request = await engineRequest(`bad-${Date.now()}`);
    const tampered = new NextRequest(request.url, {
      method: "POST",
      headers: request.headers,
      body: (await request.text()).replace("short_text", "long_text"),
    });
    const response = await POST(tampered);
    expect(response.status).toBe(401);
    expect(later).toHaveLength(0);
  });
});
