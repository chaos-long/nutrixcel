import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { POST as analyze, GET as status } from "@/app/api/analyze-dish/route";
import { POST as scan } from "@/app/api/scan-label/route";
import { boundedJson, createRateLimiter } from "@/lib/server/api";
import { analyzeDishClient, scanLabelClient } from "@/lib/client-api";

const request = (body: unknown, extraHeaders?: Record<string, string>) => new NextRequest(
  "http://localhost/api/test",
  { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...extraHeaders } },
);
const sample = { dishName: "Thịt kho tàu", servings: 2 };
const decomposition = {
  ...sample,
  itemType: "cooked_dish",
  ingredients: [{ id: "ingredient-1", name: "Gạo", amount: 100, category: "starch" }],
};
const geminiApproval = { "X-NutriXcel-Provider": "gemini" };
const barcode = { mode: "barcode", barcode: "1234567890123", consent: true };
const geminiError = { error: "FAKE_KEY MUST NOT APPEAR" };
let fetchMock: MockInstance<typeof fetch>;

beforeEach(() => {
  vi.stubEnv("AI_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_API_KEY", "FAKE_KEY");
  fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
    throw new Error("unexpected upstream request");
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  // Move beyond the per-process outbound quota window for independent tests.
  vi.useRealTimers();
});

describe("privacy at API boundaries", () => {
  it("uses an exact curated recipe without consent or external calls and returns only raw extraction", async () => {
    const response = await analyze(request(sample));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual(["decomposition", "providerLabel", "sourceMode"].sort());
    expect(body.sourceMode).toBe("demo_offline");
    expect(body.decomposition.ingredients.length).toBeGreaterThan(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["conditions", "medications", "allergies", "members", "apiKey"])("rejects unsolicited %s data", async (field) => {
    expect((await analyze(request({ ...sample, [field]: ["test"] }))).status).toBe(400);
    expect((await scan(request({ ...barcode, [field]: ["test"] }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects client-supplied AI headers and cross-origin requests", async () => {
    expect((await analyze(request(sample, { "x-custom-ai-key": "fake" }))).status).toBe(400);
    expect((await scan(request(barcode, { "x-custom-ai-provider": "openai" }))).status).toBe(400);
    expect((await scan(request(barcode, { origin: "https://example.invalid" }))).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("permits matching loopback origins after NextURL normalization without mixing hosts or ports", async () => {
    for (const host of ["127.0.0.1", "[::1]", "localhost"]) {
      expect((await analyze(request(sample, { host, origin: `http://${host}` }))).status).toBe(200);
    }
    for (const [host, origin] of [["127.0.0.1", "http://localhost"], ["localhost", "http://localhost:9000"],
      ["example.invalid", "http://example.invalid"], ["localhost", "null"]]) {
      expect((await analyze(request(sample, { host, origin }))).status).toBe(403);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requires deliberate consent for barcode and image processing", async () => {
    expect((await scan(request({ mode: "barcode", barcode: barcode.barcode }))).status).toBe(400);
    expect((await scan(request({ mode: "image", imageDataUrl: "data:image/png;base64,AA==", consent: false }))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never enables an AI provider by key presence alone and exposes no key in status", async () => {
    vi.stubEnv("AI_PROVIDER", "demo");
    expect((await analyze(request({ ...sample, consent: true }))).status).toBe(422);
    expect((await scan(request({ mode: "image", imageDataUrl: "data:image/png;base64,AA==", consent: true }))).status).toBe(422);
    const body = await (await status()).json();
    expect(body.hasServerKey).toBe(false);
    expect(JSON.stringify(body)).not.toContain("FAKE_KEY");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects missing, mismatched or invalid provider expectations before any AI request", async () => {
    const jpeg = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#ffffff" } })
      .jpeg().toBuffer();
    const label = { mode: "image", imageDataUrl: "data:image/jpeg;base64," + jpeg.toString("base64"), consent: true };
    const dish = { ...sample, consent: true };

    expect((await (await status()).json()).configuredProvider).toBe("gemini");
    vi.stubEnv("AI_PROVIDER", "openai");
    vi.stubEnv("OPENAI_API_KEY", "FAKE_OPENAI_KEY");
    for (const headers of [undefined, geminiApproval, { "X-NutriXcel-Provider": "invalid" }]) {
      for (const response of [await analyze(request(dish, headers)), await scan(request(label, headers))]) {
        expect(response.status).toBe(409);
        expect(await response.json()).toMatchObject({ code: "AI_PROVIDER_CHANGED", error: expect.stringContaining("xác nhận") });
      }
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends an approved live recipe only to the configured provider", async () => {
    fetchMock.mockResolvedValue(Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify(decomposition) }] } }],
    }));
    const response = await analyze(request({ ...sample, consent: true }, geminiApproval));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ sourceMode: "live_ai", decomposition });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("https://generativelanguage.googleapis.com/");
  });

  it("serializes the approved AI provider in the header and keeps barcode requests unchanged", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ decomposition, sourceMode: "live_ai", providerLabel: "Mẫu" }))
      .mockImplementation(async () => Response.json({ productName: "Mẫu", ingredientsText: "Gạo" }));
    const dish = { ...sample, consent: true as const };
    const image = { mode: "image" as const, consent: true as const, imageDataUrl: "data:image/png;base64,AA==" };
    await analyzeDishClient({ ...dish, provider: "gemini" });
    await scanLabelClient({ ...image, provider: "openrouter" });
    await scanLabelClient({ mode: "barcode", barcode: "1234567890123", consent: true });
    const requests = fetchMock.mock.calls.map(([, init]) => ({
      provider: new Headers(init?.headers).get("X-NutriXcel-Provider"),
      body: JSON.parse(String(init?.body)),
    }));
    expect(requests).toEqual([
      { provider: "gemini", body: dish },
      { provider: "openrouter", body: image },
      { provider: null, body: barcode },
    ]);
  });

  it("does not disclose upstream failures", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(geminiError), { status: 503 }));
    const response = await analyze(request({ dishName: "Bánh xèo miền Tây", servings: 2, consent: true }, geminiApproval));
    expect(response.status).toBe(502);
    expect(await response.text()).not.toContain("FAKE_KEY");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain("FAKE_KEY");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("FAKE_KEY");
  });

  it("falls back to the exact curated recipe only without free-text notes", async () => {
    fetchMock.mockImplementation(async () => Response.json(geminiError, { status: 503 }));
    const exact = await analyze(request({ ...sample, consent: true }, geminiApproval));
    expect(exact.status).toBe(200);
    expect((await exact.json()).sourceMode).toBe("demo_offline");
    const withNotes = await analyze(request({ ...sample, consent: true, extraNotes: "Thêm gừng" }, geminiApproval));
    expect(withNotes.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("returns suggestions without sending unmatched offline input", async () => {
    const result = await analyze(request({ dishName: "Bánh xèo miền Tây", servings: 2 }));
    expect(result.status).toBe(422);
    expect((await result.json()).code).toBe("OFFLINE_DEMO_UNMATCHED");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid barcode provider responses", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 1, product: { ingredients_text: 42 } }));
    expect((await scan(request(barcode))).status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("accepts only valid decoded image content and strips metadata before OCR", async () => {
    const jpeg = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#ffffff" } })
      .jpeg().withMetadata({ exif: { IFD0: { Artist: "TEST PRIVATE METADATA" } } }).toBuffer();

    fetchMock.mockResolvedValue(Response.json({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ productName: "Mẫu", ingredientsText: "Gạo" }) }] } }],
    }));
    expect((await scan(request({ mode: "image", consent: true, imageDataUrl: "data:image/png;base64," + jpeg.toString("base64") }, geminiApproval))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    const response = await scan(request({ mode: "image", consent: true, imageDataUrl: "data:image/jpeg;base64," + jpeg.toString("base64") }, geminiApproval));
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    const sent = Buffer.from(payload.contents[0].parts[1].inline_data.data, "base64");
    expect((await sharp(sent).metadata()).exif).toBeUndefined();
    expect(sent.includes("TEST PRIVATE METADATA")).toBe(false);
  });

  it("rejects oversized decoded images and invalid base64 before any upload", async () => {
    const large = Buffer.alloc(4 * 1024 * 1024 + 1).toString("base64");
    expect((await scan(request({ mode: "image", consent: true, imageDataUrl: `data:image/png;base64,${large}` }, geminiApproval))).status).toBe(413);
    expect((await scan(request({ mode: "image", consent: true, imageDataUrl: "data:image/png;base64,AB==" }, geminiApproval))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects impossible nutrient quantities in upstream barcode data", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: 1, product: { nutriments: { sugars_100g: 101 } } }));
    expect((await scan(request(barcode))).status).toBe(502);
  });

  it("rejects a stream whose partial data could look like a complete JSON request", async () => {
    vi.useFakeTimers();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{}'));
      },
    });
    const pending = boundedJson(new Response(stream), 10);
    const assertion = expect(pending).rejects.toMatchObject({ status: 408 });
    await vi.advanceTimersByTimeAsync(10_001);
    await assertion;
  });

  it("bounds JSON without trusting a claimed content length", async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("one"));
        controller.enqueue(new TextEncoder().encode("two"));
        controller.close();
      },
    });
    await expect(boundedJson(new Response(stream, { headers: { "content-length": "1" } }), 4)).rejects.toMatchObject({ status: 413 });
  });

  it("limits total requests and concurrency independently of any client header", () => {
    const limiter = createRateLimiter(2, 60000, 1);
    const release = limiter.acquire();
    expect(() => limiter.acquire()).toThrow();
    release();
    limiter.acquire()();
    expect(() => limiter.acquire()).toThrow();
  });
});
