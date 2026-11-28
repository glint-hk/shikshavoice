# ShikshaVoice — Accessibility & Manual Verification Guide

## Implemented Accessibility Features
- Semantic landmarks (`<header>`, `<nav>`, `<main>`), skip-to-main-content link, logical `h1`–`h3` hierarchy.
- `aria-live="polite"` status announcements and `role="alert"` error banners.
- `role="img"` with `<title>` and `<desc>` on all SVG diagrams, plus full HTML `<dl>` property tables.
- Minimum `44px` touch/click targets, visible focus rings, High Contrast mode, Large Text mode, and `prefers-reduced-motion` support.
- Option to disable app-generated TTS so screen-reader users avoid overlapping speech.
- Full Keyboard Command Input parity when microphone is unavailable.

## Manual Verification Checklist (Browser & Hardware Dependent)
- [ ] Real voice input in Chrome/Edge (`en-IN` and `hi-IN`) with Indian English, Hindi, and Hinglish.
- [ ] Background fan noise & low-volume mic recovery.
- [ ] Screen-free end-to-end lesson completion with NVDA / VoiceOver.
- [ ] Co-design and usability validation with blind students and special educators.
