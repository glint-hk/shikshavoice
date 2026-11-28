# ShikshaVoice — Mathematical & AI Guardrails

1. **Single Authoritative State:** All SVG diagrams, tables, transcripts, and spoken responses derive from `SessionState`.
2. **Deterministic Math Only:** No LLM or `eval()` ever computes geometry or graph values.
3. **Strict Schema Validation:** All actions (including optional Gemini responses) are validated against `StructuredActionSchema` (Zod).
4. **Bounds & Domain Checks:** Triangle dimensions restricted to `[0.1, 100]`; graph parameters to `[-50, 50]`; zero/negative/NaN/Infinity rejected; slope=0 division-by-zero avoided.
5. **Confirmation & Undo:** Parameter changes require confirmation and push immutable state snapshots before mutation.
6. **Zero-Key & Privacy:** No API keys required to start; no raw audio recordings stored.
