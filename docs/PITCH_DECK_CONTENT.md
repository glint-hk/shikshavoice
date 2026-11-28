# ShikshaVoice – Learning Beyond Sight: Pitch Deck Content (12 Slides)

## Slide 1: ShikshaVoice – Learning Beyond Sight
- Voice-first interactive mathematics learning platform for blind and visually impaired students.
- Build for Bharat (Round 2) — Inclusive Education Theme.

## Slide 2: The Accessibility Barrier in Visual Mathematics
- Conventional screen readers read text, not spatial relationships, geometric figures, or graphs.
- Blind students in Classes 9–10 NCERT mathematics often rely on sighted assistance or scarce tactile materials to explore diagrams.

## Slide 3: Primary & Secondary Users
- **Primary:** Blind and visually impaired Indian students (congenital, acquired, or partial vision) in Classes 9–10 studying in English, Hindi, and Hinglish.
- **Secondary:** Special educators, mathematics teachers, parents, and inclusive schools.

## Slide 4: Current Learning Journey vs. ShikshaVoice
- **Today:** Passive, linear descriptions -> high cognitive load -> dependence on sighted help for experimentation.
- **ShikshaVoice:** Active voice navigation -> persistent virtual spatial cursor -> live parameter manipulation -> verified feedback.

## Slide 5: Voice-First Solution & Virtual Spatial Cursor
- Students move a persistent virtual cursor (`Point A`, `Point B`, `Point C`), ask relative distance/angle questions, double dimensions in Hinglish, and verify answers independently.

## Slide 6: Working Prototype (Geometry Lab, Graph Lab, Assessment)
- **Geometry Lab:** Right-angled triangle `A(0,0)`, `B(4,0)`, `C(4,3)` with deterministic calculations, confirmation gates, and undo.
- **Graph Lab:** Linear equations (`y = 2x + 1`), slope/intercept manipulation, and Web Audio mathematical sonification.
- **Assessment:** 10 verified questions with English/Hindi/Devanagari number parsing and 3-level progressive hints.

## Slide 7: Addressable Market & Target Segments
- Focuses on secondary-school visually impaired learners across India's inclusive and special-education schools, starting with NCERT Classes 9–10 mathematics.
- *(Note: Exact national enrollment figures require formal verification with NCERT/UDISE+ datasets during Round 3.)*

## Slide 8: Technical Architecture (Zero-Key-First)
- **Layer 1 (Deterministic Core):** Next.js + TypeScript + Zod + deterministic math engines + LocalStorage. Runs with zero API keys via `docker compose up`.
- **Layer 2 (Voice Interface):** Browser Web Speech API + SpeechSynthesis + Web Audio API.
- **Layer 3 (Optional AI):** Server-side Gemini API for open-ended phrasing, with automatic fallback to Standard Mode.

## Slide 9: Third-Party Dependencies & Risks
- **Browser STT (`SpeechRecognition`):** Free, no developer key, but requires internet in Chrome/Edge and varies by browser -> mitigated by full Keyboard Command Fallback.
- **Optional Gemini API:** Usage-based cost & rate-limit/timeout risk -> mitigated by deterministic Layer 1 handling all core commands without LLM calls.

## Slide 10: Reliability & Accessibility Guardrails
- Deterministic math prevents LLM hallucinations.
- Confirmation before state mutations; ambiguity clarification (`15` vs `50`, `B` vs `C`); zero-silence-penalty during assessments.

## Slide 11: Go-To-Market Strategy
- **Phase 1 (Pilot):** Partner with 5 inclusive schools / NGOs in Uttar Pradesh and Delhi-NCR for a 100-student co-design pilot.
- **Phase 2 (Scale):** Expand across NCERT-affiliated inclusive education programmes, positioning ShikshaVoice as complementary to tactile diagrams and Braille.

## Slide 12: Proposed Impact Targets & Roadmap
- **Proposed Pilot Targets (to be validated empirically):** 80% independent diagram-exercise completion, 30% faster problem-solving, +20 pp concept score improvement, 90% voice interaction success.
- **3-Year Ambition:** Reach 10,000 visually impaired students across India.
