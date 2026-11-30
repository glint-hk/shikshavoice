# ShikshaVoice – Learning Beyond Sight

**Theme:** Inclusive Education (Build for Bharat — Round 2)  
**Zero-Key Startup:**

```bash
docker compose up --build
```

Then open **http://localhost:3000** (starts without `.env` or any API keys).

---

## 1. Problem Statement
Blind and visually impaired students in India can use conventional screen readers to read textbook text, but screen readers cannot make diagrams, geometric figures, graphs, and spatial relationships interactively explorable.

## 2. Product Solution
ShikshaVoice is a **voice-first interactive mathematics learning platform** for Classes 9–10 NCERT students. Instead of passively reading static descriptions, students use a **persistent virtual spatial cursor** to navigate vertices, sides, and angles, modify parameters verbally, hear linear graphs via **Web Audio sonification**, and solve verified assessments in **English, Hindi, and Hinglish**.

## 3. Target Users
- **Primary:** Blind and visually impaired Indian students (Classes 9–10 NCERT), including congenitally blind and partially sighted learners using ordinary smartphones/laptops.
- **Secondary:** Mathematics teachers, special educators, parents, and inclusive education institutions.

## 4. Core Features
### Implemented (P0 & P1)
- **One Big Talk Button + Hands-Free Conversation:** The whole screen is one large Talk button (or press Space/Enter anywhere). After each spoken answer the app listens again automatically, so a blind student never has to find a control; if the student stays silent it says so and waits. Large captions serve low-vision students; the diagram, typing box, quiz buttons and transcript sit in a collapsed "Screen and typing tools" section for helpers.
- **Accessible Voice-First Onboarding:** Short spoken welcome (with "welcome back" for returning students), language selector (`en-IN` / `hi-IN`), and keyboard command fallback.
- **Voice Interaction State Machine:** Explicit `READY`, `LISTENING`, `PROCESSING`, `SPEAKING`, `CLARIFYING`, `CONFIRMING`, `PAUSED`, `ERROR`, `ENDED` states with audible Web Audio cues.
- **Virtual Spatial Cursor (Geometry Lab):** Navigate `A(0,0)`, `B(4,0)`, `C(4,3)`, query relative distances (`"Point C tak distance kitna hai?"`), angles (`"What is the angle here?"`), and `"Where am I?"`.
- **Deterministic Math Engine:** Exact right-triangle and linear-graph calculations (`y = 2x + 1`), bounded validation (`0.1`–`100` for triangles; `-50`–`50` for graphs), state snapshots, and `Undo` / `Reset`.
- **Confirmation & Ambiguity Recovery:** Confirmation before modifying parameters, clarification for confusable numbers (`15` vs `50`) and points (`B` vs `C`), and `"No, I meant five"` corrections.
- **Verbal Assessment Engine:** 10 verified questions (5 Geometry + 5 Graph) accepting English, Roman Hindi (`chaubis`), and Devanagari numbers, with 3-level progressive hints.
- **Graph Lab & Sonification (P1):** Interactive slope/intercept manipulation, zero-slope horizontal special-case handling, and Web Audio API pitch-mapped graph playback.
- **Zero-Key-First + Optional Gemini Mode:** Works out-of-the-box in Standard Mode; optional `POST /api/intent` upgrades to AI-Enhanced Mode when `GEMINI_API_KEY` is configured.
- **Local Session Persistence:** Versioned `localStorage` (`shikshavoice_session_v1`) with corruption recovery.

### Planned Future Extensions (Out of Scope for Round 2)
- Arbitrary textbook PDF / diagram OCR parsing.
- Full NCERT curriculum & 3D geometry.
- Teacher analytics portal & cloud user profiles.

## 5. Architecture
1. **Layer 1 — Accessible Interface:** Next.js 15, React 19, Tailwind CSS, semantic HTML, SVG diagrams derived from authoritative state.
2. **Layer 2 — Speech Engine:** Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) + `SpeechSynthesis` + Web Audio API cues/sonification.
3. **Layer 3 — Intent Interpretation:** Deterministic multilingual parser (`lib/conversation/commandParser.ts`) + optional Gemini server route (`app/api/intent/route.ts`).
4. **Layer 4 — Validation & Guardrails:** Zod schema (`lib/validation/actionSchema.ts`), deduplication, confirmation gates.
5. **Layer 5 — Mathematical Engine:** Deterministic TypeScript functions (`geometryEngine.ts`, `graphEngine.ts`).
6. **Layer 6 — Session State:** `sessionReducer.ts` + `useSessionPersistence.ts`.
7. **Layer 7 — Response Generation:** Grounded English/Hindi spoken & transcript responses.

## 6. Supported Voice Commands
- **Navigation:** `"Start triangles"`, `"Mujhe triangles padhna hai"`, `"Open linear graphs"`, `"What am I studying?"`
- **Spatial Exploration:** `"Take me to point B"`, `"Point C par le chalo"`, `"Where am I?"`, `"Point C tak distance kitna hai?"`, `"What is the angle here?"`, `"Describe the triangle"`
- **Manipulation:** `"Triangle ki height double karo"`, `"Double the height"`, `"Set base to 8"`, `"Change slope to minus three"`, `"Intercept ko two kar do"`, `"Reset"`, `"Undo"`
- **Assessment:** `"Give me a question"`, `"My answer is 24"`, `"Mera answer chaubis hai"`, `"Give me a hint"`, `"Give me the answer"` / `"Answer batao"` (offers a hint first if the student hasn't tried; a revealed answer is marked for review and not scored), `"Next question"`
- **Numbers:** English, every Hindi number 0–99 in Roman or Devanagari (`"pachpan"`, `"पचपन"`), hundreds (`"ek sau bees"`), decimals (`"2.5"`, `"two point five"`, `"do dashamlav paanch"`), and Hindi fractions (`"dedh"`, `"dhai"`, `"saadhe teen"`, `"sava do"`, `"paune paanch"`)
- **Sonification & Controls:** `"Play the graph"`, `"Help"`, `"Repeat"`, `"Speak slowly"`, `"Stop"`, `"Pause"`, `"Resume"`

## 7. Running Locally & With Docker
### Docker (Recommended for Evaluation)
```bash
docker compose up --build
# Open http://localhost:3000
# Health check: curl http://localhost:3000/api/health
```

### Local Development
```bash
npm install
npm run dev
# Open http://localhost:3000
```

### Optional Gemini Configuration
Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`:
```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
```
If `GEMINI_API_KEY` is omitted, ShikshaVoice runs in **Standard Mode** with zero errors.

How AI-Enhanced Mode stays safe and cheap:
- Gemini is only called when the deterministic parser cannot match a phrase.
- Output is constrained by a `responseSchema`, then validated with Zod and a per-action completeness check (`lib/ai/geminiClient.ts`). Off-topic or prompt-injection input returns `NONE` and falls back to Standard Mode. Model-written text is never spoken; every parameter change still goes through the spoken confirmation step.
- `POST /api/intent` is rate limited per client (`INTENT_RATE_LIMIT_PER_MINUTE`, default 20) and globally (`INTENT_RATE_LIMIT_GLOBAL_PER_MINUTE`, default 300), returning `429` + `Retry-After`; the app then stays in Standard Mode until the window resets. Limits are in-memory: exact on a single Docker container, best effort per instance on serverless — also set a quota cap on the key in Google Cloud.

### Deploying to Vercel (Optional Live Link)
Vercel natively supports Next.js App Router and `/api/health` + `/api/intent`. Connect the `shikshavoice` directory to Vercel and deploy (no env vars required for Standard Mode; add `GEMINI_API_KEY` in Vercel project settings if desired). *Note: GitHub Pages only hosts static HTML/JS and does not support Next.js API routes, so Vercel is recommended.*

## 8. Testing
```bash
npm run typecheck
npm test
```

## 9. Browser Compatibility & Limitations
- **Voice Input (`SpeechRecognition`):** Supported in Chrome and Microsoft Edge (desktop & Android). Requires internet connectivity in Chrome/Edge because browser STT uses cloud speech services. Firefox and some Safari versions do not support `SpeechRecognition`; the **Keyboard Command Input** provides full parity.
- **Voice Output (`speechSynthesis`):** Supported in modern Chrome, Edge, Safari, and Firefox; `hi-IN` voice availability depends on OS/browser installed voices.
- **Accessibility Note:** Automated `axe-core` checks pass, but formal usability validation with blind students and special educators is an essential next step.

## 10. Privacy & Third-Party Dependencies
- No raw microphone audio is recorded or stored by ShikshaVoice.
- Session state is stored locally in the browser (`localStorage`).
- See `docs/DEPENDENCIES.md` for full third-party dependency and cost analysis.
