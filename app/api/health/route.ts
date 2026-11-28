import { NextResponse } from "next/server";
import { getConfiguredModel, isGeminiConfigured } from "@/lib/ai/geminiClient";

export async function GET() {
  const geminiConfigured = isGeminiConfigured();
  return NextResponse.json({
    status: "ok",
    app: "ShikshaVoice – Learning Beyond Sight",
    mode: geminiConfigured ? "ai-enhanced" : "standard",
    geminiConfigured,
    model: geminiConfigured ? getConfiguredModel() : null,
    timestamp: new Date().toISOString(),
  });
}
