# ShikshaVoice — Product Requirements Document (PRD)

## 1. Vision
Enable blind and visually impaired Classes 9–10 NCERT mathematics students in India to independently explore, manipulate, and understand mathematical diagrams and linear graphs through natural voice conversation.

## 2. Scope
### P0 (Implemented)
- Accessible onboarding (one big Talk button / Space bar, hands-free conversation, language selector, keyboard fallback)
- Voice interaction state machine (`READY`, `LISTENING`, `PROCESSING`, `SPEAKING`, `CLARIFYING`, `CONFIRMING`, `PAUSED`, `ERROR`, `ENDED`)
- Multilingual English, Hindi, and Hinglish command parsing & number normalization
- Geometry Lab (`A(0,0)`, `B(4,0)`, `C(4,3)`) with persistent Virtual Spatial Cursor
- Deterministic mathematics engine (`geometryEngine.ts`, `graphEngine.ts`)
- Confirmation gates, ambiguity clarification (`15` vs `50`, `B` vs `C`), and Undo/Reset
- Verbal Assessment Engine (10 verified questions, 3-level hints, zero silence penalty)
- LocalStorage persistence & Docker Compose zero-key startup

### P1 (Implemented)
- Interactive Linear Graph Lab (`y = 2x + 1`)
- Web Audio API mathematical sonification
- Optional server-side Gemini AI intent enhancement (`POST /api/intent`)
- Adjustable speech rate, high contrast, large text, and screen-reader mode

### Out of Scope (Round 2)
- Textbook PDF / OCR diagram parsing, 3D geometry, cloud profiles, teacher dashboards.
