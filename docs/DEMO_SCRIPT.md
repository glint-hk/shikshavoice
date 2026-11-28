# ShikshaVoice — 3-Minute Demo Video Script (Target: ~2:45)

## 0:00–0:20 — The Problem
- **Visual:** Open on ShikshaVoice home screen.
- **Narration:** "For blind and visually impaired students in India, screen readers can read textbook words—but when a Class 10 math question says 'Observe triangle ABC and double its height', text alone fails. ShikshaVoice turns visual math into an interactive, voice-controlled spatial environment."

## 0:20–0:35 — Onboarding & Zero-Key Architecture
- **Action:** Click **Start Learning**.
- **App speaks:** *"Welcome to ShikshaVoice... Which lesson would you like to explore?"*
- **Narration:** "ShikshaVoice runs locally via Docker with zero API keys required."

## 0:35–1:20 — Geometry Exploration in Hindi & English
- **Student speaks:** *"Mujhe triangles padhna hai."*
- **App:** Opens Geometry Lab, announces `A(0,0)`, `B(4,0)`, `C(4,3)`.
- **Student speaks:** *"Take me to point B."* -> App moves virtual spatial cursor to `VERTEX_B`, announces 90-degree angle.
- **Student speaks:** *"Point C tak distance kitna hai?"* -> App replies *"Three units."*

## 1:20–1:55 — Interactive Experimentation & Undo
- **Student speaks:** *"Triangle ki height double karo."*
- **App:** *"Change the height from 3 to 6 units while keeping the base at 4? Shall I apply this?"*
- **Student speaks:** *"Yes."* -> App updates SVG & deterministic math: *"Done. The area increased from 6 to 12 square units."*
- **Student speaks:** *"Undo."* -> Restores `3` units and area `6`.

## 1:55–2:20 — Independent Assessment
- **Student speaks:** *"Give me a question."*
- **App:** *"A triangle has a base of 6 units and a height of 8 units. What is its area?"*
- **Student speaks:** *"Mera answer chaubis hai."* -> App replies *"Correct. How did you calculate it?"*

## 2:20–2:40 — Graph Lab & Sonification
- **Student speaks:** *"Open linear graphs."* -> *"Change slope to minus three."* -> *"Yes."*
- **Student speaks:** *"Play the graph."* -> App explains falling pitch and plays Web Audio tones.

## 2:40–2:55 — Impact & Close
- **Narration:** "ShikshaVoice: making visual mathematics interactively explorable, not merely audible."
