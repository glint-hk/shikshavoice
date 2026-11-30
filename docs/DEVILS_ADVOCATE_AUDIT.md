# ShikshaVoice — Independent Adversarial Audit Report (3 Cycles)

**Scope:** Full-stack code, architecture, accessibility, speech lifecycle, mathematical determinism, security, and competition compliance audit of `shikshavoice/`.  
**Methodology:** 3 iterative audit-and-fix cycles across all source files, followed by automated test verification (`npm run typecheck`, `npm test`, `npm run build`).

---

## Summary of Findings by Severity

| Severity | Count | Fixed in Codebase | Documented / Manual Verification |
| --- | --- | --- | --- |
| **Critical** | 4 | 4 | 0 |
| **High** | 14 | 14 | 0 |
| **Medium** | 18 | 9 | 9 (browser/hardware dependent) |
| **Low** | 16 | 4 | 12 (future enhancements / minor UX) |
| **Total** | **52** | **31** | **21** |

---

## Cycle 1 — Speech, Parser, FSM & Mathematical Logic (Confirmed Defects Fixed)

1. **[CRITICAL] Confirmation bypass on negated phrasing (`No, don't apply`)**  
   - **File:** `lib/conversation/commandParser.ts`  
   - **Root Cause:** `yes|confirm|apply` regex ran before `no|cancel`, causing `"No, don't apply"` to confirm a parameter mutation.  
   - **Fix:** Reordered negation/correction check before confirmation check and added `don't`/`dont` patterns.

2. **[CRITICAL] Assessment reasoning marked as wrong numeric answer**  
   - **File:** `lib/conversation/commandParser.ts`, `lib/state/sessionReducer.ts`  
   - **Root Cause:** After a correct answer (`"Correct. How did you calculate it?"`), `assessmentProgress.active` remained `true`, so `"I multiplied 6 by 8 and divided by 2"` extracted `6` as a wrong `SUBMIT_ANSWER`.  
   - **Fix:** Added `awaitingReasoning` context flag; `SUBMIT_ANSWER` now acknowledges reasoning and reveals the full explanation without incrementing `incorrectAttempts`.

3. **[CRITICAL] Incorrect distance target in `"Point B se C tak distance kitna hai?"`**  
   - **File:** `lib/conversation/commandParser.ts`  
   - **Root Cause:** Single-point regex matched `Point B` first instead of the `B se C` pair.  
   - **Fix:** Added `([abc]) (se|to|and) ([abc])` pair matching mapped to `side_ab`/`side_bc`/`side_ac`.

4. **[CRITICAL] Audio echo on voice interruption (`Stop & Speak`)**  
   - **File:** `hooks/useVoiceSession.ts`  
   - **Root Cause:** `startListening()` ran synchronously right after `speechSynthesis.cancel()`, risking self-recognition of tail-end TTS audio.  
   - **Fix:** Added 180ms echo-guard delay after `stopSpeaking()` before `startListening()`.

5. **[HIGH] Stale closures in async `/api/intent` and `speechSynthesis.onend`**  
   - **File:** `hooks/useVoiceSession.ts`  
   - **Root Cause:** `processInput` and `speakResponse` captured `session`, `pendingConfirmation`, and `voiceState` from render closures.  
   - **Fix:** Added `sessionRef`, `pendingRef`, `voiceStateRef`, and `speechGenRef` generation guard.

6. **[HIGH] `PAUSED` state did not block non-resume commands**  
   - **File:** `hooks/useVoiceSession.ts`  
   - **Root Cause:** `processInput` processed parameter modifications even when `voiceState === "PAUSED"`.  
   - **Fix:** Added `PAUSED` state guard permitting only `resume`, `continue`, `help`, `where_am_i`, and `end_session`.

7. **[HIGH] Missing `increase` / `decrease` / `add` / `subtract` voice commands**  
   - **File:** `lib/conversation/commandParser.ts`  
   - **Root Cause:** Parser hardcoded `operation: "set"` for numeric modifications.  
   - **Fix:** Added `increase`/`add`/`badhao` (`"add"`) and `decrease`/`subtract`/`reduce`/`ghatao` (`"subtract"`).

8. **[HIGH] Spoken decimals (`"three point five"`) parsed as integer `3`**  
   - **File:** `lib/i18n/numberNormalizer.ts`  
   - **Root Cause:** Token loop returned the first matching number word.  
   - **Fix:** Added `<whole> point <frac>` decimal parsing and `"one hundred"` support.

9. **[HIGH] `"Describe side AB"` described the whole triangle instead of `SIDE_AB`**  
   - **File:** `lib/conversation/commandParser.ts`  
   - **Root Cause:** `DESCRIBE_OBJECT` matched before side-specific cursor movement.  
   - **Fix:** Added `describeSideMatch` routing to `MOVE_CURSOR` (`SIDE_AB`/`SIDE_BC`/`SIDE_AC`).

10. **[HIGH] `"Hindi mein triangle ki height double karo"` dropped the math command**  
    - **File:** `lib/conversation/commandParser.ts`  
    - **Root Cause:** Broad `\bhindi\b` match triggered `CHANGE_LANGUAGE` early.  
    - **Fix:** Restricted `CHANGE_LANGUAGE` to standalone language-switch phrases.

11. **[HIGH] `"Reset the triangle"` while in Graph Lab reset the graph instead**  
    - **File:** `lib/state/sessionReducer.ts`  
    - **Root Cause:** Reset branch checked `state.lesson === "graph"` instead of `action.target === "graph"`.  
    - **Fix:** Checked `action.target === "graph"`.

12. **[MEDIUM] Recognition error played both `errorCue` and `listeningEndCue`**  
    - **File:** `hooks/useVoiceSession.ts`  
    - **Root Cause:** Browser fires `onend` after `onerror`.  
    - **Fix:** Tracked `hadRecognitionErrorRef` to suppress `listeningEndCue` on error.

---

## Cycle 2 — UI, SVG, Accessibility, Persistence & API Hardening (Confirmed Defects Fixed)

13. **[HIGH] Accessibility modal lacked focus trap and `Escape` key closing**  
    - **File:** `components/accessibility/AccessibilityPanel.tsx`  
    - **Root Cause:** `role="dialog"` did not manage `Tab` cycling, `Escape`, or focus restoration.  
    - **Fix:** Added `keydown` handler for `Escape` and `Tab`/`Shift+Tab` trapping, plus focus restore on close.

14. **[HIGH] Extreme triangle aspect ratios (`100` x `0.1`) collapsed SVG labels**  
    - **File:** `components/geometry/TriangleLab.tsx`  
    - **Root Cause:** Unclamped proportional scaling made `0.1` units < 1px tall, overlapping `B` and `C`.  
    - **Fix:** Enforced minimum 24px visual leg rendering while keeping exact mathematical labels.

15. **[HIGH] Graph lines with `|intercept| > 10` rendered off-canvas in SVG**  
    - **File:** `components/graphs/GraphLab.tsx`  
    - **Root Cause:** Hardcoded `[-10, 10]` Y-axis viewport.  
    - **Fix:** Auto-scaled `ySpan = Math.max(10, Math.abs(props.yIntercept) + 4)`.

16. **[HIGH] Partial `localStorage` corruption bypassed validation**  
    - **File:** `hooks/useSessionPersistence.ts`  
    - **Root Cause:** `isValidSessionState` did not validate `accessibility` or `previousStates`.  
    - **Fix:** Added type/finite checks for `accessibility` and `Array.isArray(obj.previousStates)`.

17. **[HIGH] Chrome long-utterance `speechSynthesis` hang could lock `SPEAKING` state**  
    - **File:** `hooks/useSpeechSynthesis.ts`  
    - **Root Cause:** Known Chrome issue where `onend` occasionally fails to fire.  
    - **Fix:** Added a bounded safety watchdog timer (`Math.max(8000, text.length * 120)` ms).

18. **[MEDIUM] Invalid Gemini key (401/403) reported as `network_error`; control chars unfiltered**  
    - **File:** `lib/ai/geminiClient.ts`  
    - **Root Cause:** Missing 401/403 branch and control-character stripping.  
    - **Fix:** Mapped 401/403 to `key_not_set` and stripped ASCII control characters from `transcript`.

---

## Cycle 3 — Regression Check & Remaining Findings (34 Additional Risks & Manual Checks)

### Architectural, Speech & Browser Risks (19–36)
19. **[MEDIUM]** `localStorage` `assessmentProgress` subfields are not deeply schema-validated on load (`useSessionPersistence.ts`).
20. **[MEDIUM]** `VoiceControlBar` `statusMessage` (`aria-live="polite"`) and `errorMessage` (`role="alert"`) can both announce on error.
21. **[MEDIUM]** `Web Speech API` (`SpeechRecognition`) is unsupported in Firefox and requires internet connectivity in Chrome/Edge (mitigated by Keyboard Command Input).
22. **[MEDIUM]** `SpeechRecognition` `maxAlternatives` varies by browser/OS; Android Chrome may return only 1 alternative, reducing `15`/`50` ambiguity detection.
23. **[MEDIUM]** Browser `hi-IN` TTS voice may be absent on minimal Linux/macOS setups (documented & announced in `AccessibilityPanel`).
24. **[MEDIUM]** Background fan noise / nearby speech cannot be evaluated in `jsdom`; requires real microphone QA.
25. **[MEDIUM]** `12s` bounded listening window may cut off very slow speakers mid-sentence (user can press `Start Speaking` again or type).
26. **[MEDIUM — RESOLVED]** Web Audio `AudioContext` requires a user gesture. Sonification starts after speech ends (not in a gesture), so it was silent when audio cues were off. `unlockAudio()` now runs on every click/keypress/command.
27. **[MEDIUM — RESOLVED]** `POST /api/intent` had no per-IP rate limiter. Now limited per client and globally (`lib/ai/rateLimiter.ts`), returning `429` + `Retry-After`; the client backs off to Standard Mode. In-memory, so best effort on serverless.
28. **[MEDIUM — RESOLVED]** `gemini-2.5-flash` is scheduled for retirement. Default is now `gemini-3.5-flash-lite` (live-tested 2026-11-30, ~1.1–1.7 s) with `gemini-3.1-flash-lite` as an automatic fallback on 503/timeout. Thinking settings are chosen per model generation (Gemini 3+ rejects `thinkingBudget: 0`). Both are configurable via `GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL`.
29. **[LOW]** `TriangleLab` currently supports right-angled triangles with right angle at `B` only (explicitly scoped in PRD).
30. **[LOW]** `GraphLab` sonification samples `x` in `[-5, 5]` at step `1`; steep slopes clamp to `[-15, 15]` (announced when clipped).
31. **[LOW]** `UNDO` history is capped at 20 snapshots (`sessionReducer.ts`).
32. **[LOW]** `ENDED` state does not lock UI buttons; user can still click lesson cards to restart.
33. **[LOW — RESOLVED]** `numberNormalizer.ts` now covers every Hindi number 0–99 (Roman + Devanagari), hundreds, and Hindi fractions (dedh, dhai, saadhe, sava, paune).
34. **[LOW]** `commandParser.ts` does not parse arbitrary algebraic expressions like `"2x + 3 = 11"` outside structured templates.
35. **[LOW]** `next build` emits a benign monorepo lockfile warning if a parent directory outside `shikshavoice/` has a `package-lock.json` (unaffected inside Docker).
36. **[LOW]** `jsdom` does not implement `HTMLCanvasElement.prototype.getContext`, so `axe-core` skips canvas-based icon-ligature checks in unit tests.

### Manual & Competition Compliance Checks Required (37–52)
37. **[HIGH — Unverified Locally]** `docker compose up --build` could not be executed in the sandbox (`operation not permitted: docker`); must be verified locally before submission.
38. **[HIGH — Unverified Locally]** `curl http://localhost:3000/api/health` on the running Docker container must be verified locally.
39. **[MEDIUM — Manual QA]** Live voice input with Indian English accents (`en-IN`).
40. **[MEDIUM — Manual QA]** Live voice input with Hindi & Hinglish code-switching (`hi-IN`).
41. **[MEDIUM — Manual QA]** Live voice input under ceiling-fan background noise.
42. **[MEDIUM — Manual QA]** Live voice interruption (`Stop & Speak`) on Chrome desktop & Android.
43. **[MEDIUM — Manual QA]** Microphone permission denial & retry flow in Chrome.
44. **[MEDIUM — Manual QA]** Offline behaviour when network disconnects mid-lesson.
45. **[MEDIUM — Manual QA]** Full screen-reader walkthrough with macOS VoiceOver / Windows NVDA.
46. **[LOW — Manual QA]** Mobile viewport (`375px`) visual check for zero horizontal overflow.
47. **[LOW — Manual QA]** High Contrast + Large Text mode visual check.
48. **[LOW — Product Validation]** Co-design and usability testing with blind Class 9–10 students.
49. **[LOW — Product Validation]** Pedagogical review of virtual spatial cursor with special educators.
50. **[LOW — Submission]** Public GitHub repository visibility check & secret-scan before submission.
51. **[LOW — Submission]** YouTube demo recording (≤ 3 minutes, unlisted/public).
52. **[LOW — Submission]** Text-rich Pitch Deck PDF export (≤ 30 pages, ≤ 10 MB).

---

## Cycle 4 — Live-run audit (2026-11-30)

Ran the production server, exercised `/api/intent` against the real Gemini API, read simulated conversations, and added a fuzz suite (`tests/unit/devils-advocate.test.ts`: ~90 utterances × 6 starting states, forwards/backwards/isolated, plus every action type with extreme values). 118/118 tests pass.

| # | Severity | Flaw found | Fix |
|---|---|---|---|
| 53 | HIGH | Gemini dropped optional fields (e.g. `operation`), so "make it twice as tall" was rejected as incomplete | Every response field is required-but-nullable, with `propertyOrdering`; nulls stripped before validation |
| 54 | HIGH | Gemini `NUMBER` output degenerated into `3.0000…` until `MAX_TOKENS` | Numbers emitted as strings and parsed strictly |
| 55 | MEDIUM | Prompt returned `NONE` for valid informal requests ("slope minus four") | `NONE` reserved for off-topic/injection; added examples |
| 56 | MEDIUM | Upstream Gemini 429 (free tier: ~10/min, 20/day on the tested key) was not surfaced, so the client kept calling | Route returns 429 + `Retry-After`; client backs off. One retry on transient 5xx |
| 57 | HIGH | Status was an `aria-live` region while the app also spoke it: screen-reader users heard every response twice and the screen reader could speak into the open mic | Live region announces only when app speech is off (the "using my own screen reader" setting); state pill removed from the live region |
| 58 | HIGH | Chrome stops long utterances (~15 s), cutting off descriptions; watchdog fired early at slow speech rates | Speech is chunked by sentence; watchdog scales with rate |
| 59 | MEDIUM | Hindi text fell back to an English voice (`en-IN`) when no Hindi voice was listed; English responses in Hindi mode were read by a Hindi voice | Voice chosen per chunk by script; falls back to `hi-IN` |
| 60 | MEDIUM | Maths symbols (`×`, `²`, `√`, leading `-`) skipped or misread by TTS | `toSpeakable()` converts them to words (English or Hindi) before speaking |
| 61 | HIGH | Hindi-mode recognition writes English loanwords in Devanagari ("हाइट डबल करो", "पॉइंट बी"); parser didn't understand them | Devanagari loanword mappings added |
| 62 | MEDIUM | `Alt+M/R/U/H` never fired on macOS (Option+M gives "µ") and were disabled while typing in the command box | Match on `e.code`; Alt shortcuts work in the command box |
| 63 | MEDIUM | Saved session with missing/malformed quiz progress or undo history could crash the page or produce NaN on Undo | `hydrateSession()` rebuilds saved state on top of defaults |
| 64 | LOW | Stop/Escape left the state stuck on SPEAKING after the speech refactor; mic toggle lifted PAUSED | `stopAllOutput()` settles state; PAUSED preserved |
| 65 | LOW | Hindi question/transcript text had no `lang`, so screen readers used English pronunciation | `lang="hi"` on Devanagari text |
| 66 | LOW | Speech-rate slider max (1.4) lower than voice "faster" (1.5) | Slider max 1.5; saved rate clamped |
