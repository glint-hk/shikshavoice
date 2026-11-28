# ShikshaVoice — System Architecture

## 7-Layer Zero-Key-First Architecture
1. **Accessible Interface (`app/page.tsx`, `components/`)**: Semantic HTML, SVG diagrams generated from authoritative math state, `aria-live="polite"` status region, keyboard command fallback.
2. **Speech Engine (`hooks/useSpeechRecognition.ts`, `hooks/useSpeechSynthesis.ts`, `lib/sonification/audioEngine.ts`)**: Browser Web Speech API (`en-IN`, `hi-IN`, `maxAlternatives = 5`), SpeechSynthesis with immediate interruption, and Web Audio API cues/sonification.
3. **Intent Interpretation (`lib/conversation/commandParser.ts`, `app/api/intent/route.ts`)**: Deterministic multilingual parser runs first with zero API keys; optional Gemini API fallback when `GEMINI_API_KEY` is set.
4. **Validation & Guardrails (`lib/validation/actionSchema.ts`)**: Strict Zod `StructuredActionSchema`, numerical bounds (`0.1`–`100` triangle, `-50`–`50` graph), duplicate command suppression.
5. **Mathematical Engine (`lib/mathematics/geometryEngine.ts`, `graphEngine.ts`)**: Pure deterministic TypeScript functions.
6. **Session State (`lib/state/sessionReducer.ts`, `hooks/useSessionPersistence.ts`)**: Pure state reducer + versioned `localStorage` (`shikshavoice_session_v1`).
7. **Response Generation**: Concise, grounded English/Hindi spoken responses.
