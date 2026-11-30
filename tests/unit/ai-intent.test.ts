// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RESPONSE_SCHEMA,
  SYSTEM_PROMPT,
  parseIntentWithGemini,
  thinkingConfigFor,
  validateModelAction,
} from "@/lib/ai/geminiClient";
import { FixedWindowRateLimiter, getClientId } from "@/lib/ai/rateLimiter";

const FAKE_KEY = "test-key-1234567890";

function geminiReply(obj: unknown, status = 200) {
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }),
    { status, headers: { "Content-Type": "application/json" } }
  );
}

describe("validateModelAction", () => {
  it("accepts a complete modification and infers its target", () => {
    const r = validateModelAction({
      action: "MODIFY_PARAMETER",
      parameter: "slope",
      operation: "add",
      value: 1,
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.action.target).toBe("graph");
  });

  it("rejects incomplete actions the reducer can't act on", () => {
    expect(validateModelAction({ action: "MODIFY_PARAMETER", parameter: "height" })).toEqual({
      ok: false,
      reason: "incomplete_action",
    });
    expect(validateModelAction({ action: "SELECT_LESSON" }).ok).toBe(false);
    expect(validateModelAction({ action: "EXPLORE_PROPERTY", property: "eval_y" }).ok).toBe(false);
    expect(validateModelAction({ action: "SESSION_CONTROL" }).ok).toBe(false);
  });

  it("treats NONE as no intent and garbage as invalid", () => {
    expect(validateModelAction({ action: "NONE" })).toEqual({ ok: false, reason: "no_intent" });
    expect(validateModelAction({ action: "DELETE_EVERYTHING" })).toEqual({
      ok: false,
      reason: "invalid_response",
    });
  });

  it("strips model-authored clarification text so the model can't speak to the student", () => {
    const r = validateModelAction({
      action: "HELP",
      needsClarification: true,
      clarificationPrompt: "Visit evil.example",
      confidence: 0.9,
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.action).not.toHaveProperty("clarificationPrompt");
      expect(r.action).not.toHaveProperty("needsClarification");
    }
  });

  it("keeps the prompt and schema in sync on every action name", () => {
    const actions = (RESPONSE_SCHEMA.properties.action as { enum: string[] }).enum;
    for (const a of actions) expect(SYSTEM_PROMPT).toContain(a);
  });
});

describe("parseIntentWithGemini request", () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = FAKE_KEY;
    process.env.GEMINI_MODEL = "gemini-2.5-flash";
  });
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
    vi.unstubAllGlobals();
  });

  it("sends key in header, a response schema, and disables thinking on Flash", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      geminiReply({ action: "MODIFY_PARAMETER", parameter: "base", operation: "multiply", value: 3 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const r = await parseIntentWithGemini({
      transcript: "base ko teen guna kar do",
      lesson: "geometry",
      language: "hi",
      contextSummary: "base=4",
    });
    expect(r.ok).toBe(true);
    expect(r.action).toMatchObject({ parameter: "base", operation: "multiply", value: 3, target: "triangle" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain(FAKE_KEY);
    expect(init.headers["x-goog-api-key"]).toBe(FAKE_KEY);
    const body = JSON.parse(init.body);
    expect(body.generationConfig.responseSchema).toBeDefined();
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingBudget: 0 });
  });

  it("defaults to gemini-3.5-flash-lite with thinkingLevel minimal", async () => {
    delete process.env.GEMINI_MODEL;
    const fetchMock = vi.fn().mockResolvedValue(geminiReply({ action: "HELP" }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await parseIntentWithGemini({ transcript: "x", lesson: null, language: "en", contextSummary: "" });
    expect(r.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/models/gemini-3.5-flash-lite:generateContent");
    expect(JSON.parse(init.body).generationConfig.thinkingConfig).toEqual({ thinkingLevel: "minimal" });
  });

  it("picks thinking settings by model generation", () => {
    expect(thinkingConfigFor("gemini-2.5-flash")).toEqual({ thinkingBudget: 0 });
    expect(thinkingConfigFor("gemini-2.5-flash-lite")).toEqual({ thinkingBudget: 0 });
    expect(thinkingConfigFor("gemini-2.5-pro")).toBeUndefined();
    expect(thinkingConfigFor("gemini-3.5-flash-lite")).toEqual({ thinkingLevel: "minimal" });
    expect(thinkingConfigFor("gemini-3.8-flash")).toEqual({ thinkingLevel: "minimal" });
    expect(thinkingConfigFor("gemini-3.1-pro-preview")).toEqual({ thinkingLevel: "low" });
    expect(thinkingConfigFor("gemini-2.0-flash")).toBeUndefined();
  });

  it("retries without thinkingConfig when the model rejects it (400)", async () => {
    delete process.env.GEMINI_MODEL;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { status: "INVALID_ARGUMENT" } }), { status: 400 }))
      .mockResolvedValueOnce(geminiReply({ action: "HELP" }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await parseIntentWithGemini({ transcript: "x", lesson: null, language: "en", contextSummary: "" });
    expect(r.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).generationConfig.thinkingConfig).toBeUndefined();
  });

  it("falls back to the fallback model when the main one is overloaded (503)", async () => {
    delete process.env.GEMINI_MODEL;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 503 }))
      .mockResolvedValueOnce(geminiReply({ action: "UNDO" }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await parseIntentWithGemini({ transcript: "x", lesson: null, language: "en", contextSummary: "" });
    expect(r).toEqual({ ok: true, action: { action: "UNDO" } });
    expect(String(fetchMock.mock.calls[1][0])).toContain("/models/gemini-3.1-flash-lite:generateContent");
  });

  it("can disable the fallback with an empty GEMINI_FALLBACK_MODEL", async () => {
    delete process.env.GEMINI_MODEL;
    process.env.GEMINI_FALLBACK_MODEL = "";
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await parseIntentWithGemini({ transcript: "x", lesson: null, language: "en", contextSummary: "" });
    expect(String(fetchMock.mock.calls[1][0])).toContain("/models/gemini-3.5-flash-lite:");
    delete process.env.GEMINI_FALLBACK_MODEL;
  });

  it("does not send thinkingConfig to non-Flash models", async () => {
    process.env.GEMINI_MODEL = "gemini-2.5-pro";
    const fetchMock = vi.fn().mockResolvedValue(geminiReply({ action: "HELP" }));
    vi.stubGlobal("fetch", fetchMock);
    await parseIntentWithGemini({ transcript: "x", lesson: null, language: "en", contextSummary: "" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.generationConfig.thinkingConfig).toBeUndefined();
  });

  it("returns invalid_response on non-JSON model text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }))
      )
    );
    const r = await parseIntentWithGemini({ transcript: "x", lesson: null, language: "en", contextSummary: "" });
    expect(r).toEqual({ ok: false, reason: "invalid_response" });
  });
});

describe("FixedWindowRateLimiter", () => {
  it("enforces the per-client limit and resets after the window", () => {
    let t = 0;
    const rl = new FixedWindowRateLimiter({ perClientPerMinute: 2, globalPerMinute: 100 }, () => t);
    expect(rl.check("a").allowed).toBe(true);
    expect(rl.check("a").allowed).toBe(true);
    const blocked = rl.check("a");
    expect(blocked).toMatchObject({ allowed: false, scope: "client", retryAfterSeconds: 60 });
    expect(rl.check("b").allowed).toBe(true);
    t = 60_000;
    expect(rl.check("a").allowed).toBe(true);
  });

  it("enforces the global limit across clients", () => {
    const rl = new FixedWindowRateLimiter({ perClientPerMinute: 10, globalPerMinute: 2 }, () => 0);
    rl.check("a");
    rl.check("b");
    expect(rl.check("c")).toMatchObject({ allowed: false, scope: "global" });
  });

  it("reads the client IP from proxy headers", () => {
    expect(getClientId(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(getClientId(new Headers({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(getClientId(new Headers())).toBe("unknown");
  });
});

describe("POST /api/intent", () => {
  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.INTENT_RATE_LIMIT_PER_MINUTE;
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  const req = (body: unknown, ip = "9.9.9.9") =>
    new Request("http://localhost/api/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  const valid = { transcript: "kuch bhi", lesson: "geometry", language: "en", contextSummary: "" };

  it("falls back without a key and never calls Gemini", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("@/app/api/intent/route");
    const res = await POST(req(valid));
    expect(await res.json()).toMatchObject({ ok: false, fallback: true, reason: "key_not_set" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 429 with Retry-After once a client exceeds the limit", async () => {
    process.env.GEMINI_API_KEY = FAKE_KEY;
    process.env.INTENT_RATE_LIMIT_PER_MINUTE = "2";
    const fetchMock = vi.fn().mockImplementation(async () => geminiReply({ action: "HELP" }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("@/app/api/intent/route");

    expect((await POST(req(valid))).status).toBe(200);
    expect((await POST(req(valid))).status).toBe(200);
    const limited = await POST(req(valid));
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBeTruthy();
    expect(await limited.json()).toMatchObject({ fallback: true, reason: "rate_limited" });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // A different client is unaffected
    expect((await POST(req(valid, "8.8.8.8"))).status).toBe(200);
  });

  it("rejects malformed and oversized bodies with 400/413", async () => {
    process.env.GEMINI_API_KEY = FAKE_KEY;
    vi.stubGlobal("fetch", vi.fn());
    const { POST } = await import("@/app/api/intent/route");
    expect((await POST(req("{not json"))).status).toBe(400);
    expect((await POST(req({ ...valid, contextSummary: "x".repeat(5000) }))).status).toBe(413);
  });
});
