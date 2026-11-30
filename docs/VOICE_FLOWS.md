# ShikshaVoice — Voice Flows & Recovery Scenarios

## 1. Onboarding Flow
- User presses the big **Talk** button or Space -> App gives a short welcome and starts listening automatically. After every answer it listens again (hands-free); on silence it says it is waiting and stops until the next press.
- User says `"Mujhe triangles padhna hai"` -> Opens Geometry Lab and describes `A(0,0)`, `B(4,0)`, `C(4,3)`.

## 2. Virtual Spatial Cursor Flow
- `"Take me to point B"` -> Cursor moves to `VERTEX_B`, announces coordinates `(4, 0)`, relative positions of A & C, and 90° angle.
- `"Point C tak distance kitna hai?"` -> Computes distance from current cursor (`B`) to `C` -> `"Three units."`
- `"Where am I?"` -> Reports current cursor state.

## 3. Manipulation, Confirmation & Undo
- `"Triangle ki height double karo"` -> Enters `CONFIRMING`, asks `"Change the height from 3 to 6 units while keeping the base at 4? Shall I apply this?"`
- `"Yes"` -> Snapshots previous state, updates height to 6, announces area change `6 -> 12`.
- `"Undo"` -> Restores snapshot (`height = 3`, `area = 6`).

## 4. Error & Ambiguity Recovery
- **15 vs 50 / B vs C**: Enters `CLARIFYING`, asks user to choose before mutating state.
- **No-speech**: Preserves assessment question and thinking time; never reveals answer.
- **Mic denied / unsupported**: Announces error + offers Retry & Keyboard Command Input.
