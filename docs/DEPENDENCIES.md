# ShikshaVoice — Third-Party Dependencies, Risks & Cost Analysis

## 1. Dependency Matrix

| Dependency | Purpose | Mandatory? | Credentials Required? | Internet Required? | License | Cost Exposure | Failure Behaviour & Fallback |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Web Speech API (`SpeechRecognition`)** | Browser speech-to-text | Optional (voice input) | No | Yes (in Chrome/Edge) | W3C Web Standard | \$0 | Announces error/unsupported state; falls back to Keyboard Command Input |
| **Web Speech Synthesis API** | Spoken responses | Optional (voice output) | No | No (OS voices) | W3C Web Standard | \$0 | Falls back to screen-reader `aria-live` status + transcript |
| **Web Audio API** | State cues & graph sonification | Optional | No | No | W3C Web Standard | \$0 | Silently skipped if unavailable; verbal descriptions remain intact |
| **Next.js + React + Tailwind + Zod** | Web framework & validation | Mandatory | No | No (at runtime) | MIT | \$0 | Self-contained in Docker image |
| **Google Gemini API (`gemini-3.5-flash-lite`, fallback `gemini-3.1-flash-lite`)** | Enhanced natural-language intent parsing | Optional (Layer 3) | Yes (`GEMINI_API_KEY`) | Yes | Commercial API | Usage-based | 5s budget, fallback model on 503 / missing key / 429 automatically falls back to Standard Mode |
| **Hosting (Docker / Vercel)** | Serving the web app | Mandatory for live link | Platform account | Yes | MIT / Commercial | \$0 (Hobby/local Docker) | Judges run locally via `docker compose up --build` |

## 2. Cost Formula for Optional AI Mode

Because Layer 1 (Deterministic Core) handles all documented English, Hindi, and Hinglish commands without calling an LLM, AI inference is only invoked for unrecognized open-ended utterances when `GEMINI_API_KEY` is configured:

```text
Estimated AI cost per student =
  Monthly open-ended AI requests per student
  x Average tokens per request (~350 input + ~80 output)
  x Applicable Gemini token pricing (check ai.google.dev/pricing at deployment)
```

*(Note: Exact per-token pricing is not hardcoded here and should be verified against official Google AI pricing documentation prior to commercial scaling.)*
