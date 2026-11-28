import { NextResponse } from "next/server";
import { z } from "zod";
import {
  isGeminiConfigured,
  parseIntentWithGemini,
} from "@/lib/ai/geminiClient";

const IntentPayloadSchema = z.object({
  transcript: z.string().min(1).max(500),
  lesson: z.enum(["geometry", "graph"]).nullable(),
  language: z.enum(["en", "hi"]),
  contextSummary: z.string().max(500).default(""),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = IntentPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, fallback: true, reason: "invalid_request" },
        { status: 400 }
      );
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        reason: "key_not_set",
        message: "Gemini API key not set. Running in deterministic Standard Mode.",
      });
    }

    const result = await parseIntentWithGemini(parsed.data);
    if (!result.ok || !result.action) {
      return NextResponse.json({
        ok: false,
        fallback: true,
        reason: result.reason ?? "invalid_response",
      });
    }

    return NextResponse.json({
      ok: true,
      fallback: false,
      action: result.action,
    });
  } catch {
    return NextResponse.json(
      { ok: false, fallback: true, reason: "server_error" },
      { status: 500 }
    );
  }
}
