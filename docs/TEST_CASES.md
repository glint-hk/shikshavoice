# ShikshaVoice — Test Cases & Verification Status

## Automated Tests (Executed via `npm test`)
- `tests/unit/mathematics.test.ts` (10 tests): Triangle coordinates/sides/angles/area/perimeter, double/half height, base modification, invalid input rejection, reset & compare, relative cursor distance, graph positive/negative/zero slope, horizontal special cases, sonification sampling & clamping.
- `tests/unit/conversation.test.ts` (5 tests): EN/HI/Hinglish lesson selection, end-to-end spatial cursor + double height + confirm + undo flow, cancel & number correction (`No, I meant five`), ambiguous number (`15`/`50`) & point (`B`/`C`) clarification, incomplete command handling, assessment with Hindi number (`chaubis`) & progressive hints, Zod schema validation.
- `tests/integration/ui-accessibility.test.tsx` (1 test): Onboarding render, keyboard command navigation to Geometry Lab, accessible SVG `<title>`/`<desc>`, and `axe-core` audit (0 violations).

## Manual Tests (Require Live Browser / Docker Daemon)
- `docker compose up --build` and `curl http://localhost:3000/api/health`
- Live microphone Web Speech API (`en-IN` / `hi-IN`), SpeechSynthesis, and Web Audio playback.
- Real-world background noise, Indian regional accents, and screen-reader testing (VoiceOver/NVDA).
