# Simulation Engine 1.0 — pilot

Six laboratories, sixteen bounded cases, seven-stop composite practice. Open simulation-preview.html via local HTTP server on feature/content-engine-v1. The content preview links to it.

Files: content/simulations-01.json (scenario data); src/simulation-engine.mjs (validation and deterministic evaluation); src/simulation-renderer.mjs (SVG); tests/simulation-engine.test.mjs (32 logic checks). Run node tests/simulation-engine.test.mjs.

Educational scopes: roles and road elements, predetermined consequences of yielding, entry and exit, seat belts, and combined practice. The diagrams are schematic, not precise geometry or actual Moscow locations. The yielding experiments use outcomes explicitly stated in the question, not vehicle dynamics or gap calculations. Passing one rule does not imply overall permission to drive. All cases remain draft and need independent instructor review and visual review.

Progress: vp_simulation_preview_v1 stores completed guided-practice case IDs separately. No automatic mastery or spaced-review credit is awarded. No data migration or reset of existing story/learning keys. Repeated scenarios in composite practice do not increase the count of distinct completed scenarios.

Sources: PDD RF decree 1090, clauses 1.2, 1.5, 8.3, 2.1.2, 5.1. Preliminary check 2026-12-10; legal and editorial sign-off pending. No real-time vehicle physics, collision detection, generalized signs, free placement or 3D yet. Browser/device QA pending. Main unchanged.
