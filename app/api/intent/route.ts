import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isGeminiConfigured,
  parseIntentWithGemini,
} from "@/lib/ai/geminiClient";
import {
  FixedWindowRateLimiter,
  getClientId,
  getRateLimitConfig,
} from "@/lib/ai/rateLimiter";

const IntentPayloadSchema = z.object({
  transcript: z.string().min(1).max(500),
  lesson: z.enum(["geometry", "graph"]).nullable(),
  language: z.enum(["en", "hi"]),
  contextSummary: z.string().max(500).default(""),
});

const MAX_BODY_BYTES = 4096;

// One limiter per server process (module scope survives across requests)
const limiter = new FixedWindowRateLimiter(getRateLimitConfig());

export async function POST(request: Request) {
  // Without a key no paid call can happen, so skip limiting and answer cheaply
  if (!isGeminiConfigured()) {
    return NextResponse.json({
      ok: false,
      fallback: true,
      reason: "key_not_set",
      message: "Gemini API key not set. Running in deterministic Standard Mode.",
    });
  }

  const decision = limiter.check(getClientId(request.headers));
  if (!decision.allowed) {
    return NextResponse.json(
      {
        ok: false,
        fallback: true,
        reason: "rate_limited",
        retryAfterSeconds: decision.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(decision.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return NextResponse.json(
        { ok: false, fallback: true, reason: "payload_too_large" },
        { status: 413 }
      );
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { ok: false, fallback: true, reason: "invalid_request" },
      { status: 400 }
    );
  }

  const parsed = IntentPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, fallback: true, reason: "invalid_request" },
      { status: 400 }
    );
  }

  try {
    const result = await parseIntentWithGemini(parsed.data);
    if (result.reason === "rate_limit") {
      // Upstream quota (e.g. Gemini free tier ~10 requests/min): tell the
      // client to back off so it stops paying a round trip per utterance.
      return NextResponse.json(
        { ok: false, fallback: true, reason: "rate_limited", retryAfterSeconds: 30 },
        { status: 429, headers: { "Retry-After": "30" } }
      );
    }
    if (!result.ok || !result.action) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        reason: result.reason ?? "invalid_response",
      });
    }
    return NextResponse.json({ ok: true, fallback: false, action: result.action });
  } catch {
    return NextResponse.json(
      { ok: false, fallback: true, reason: "server_error" },
      { status: 500 }
    );
  }
}
