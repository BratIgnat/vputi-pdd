# Prototype 3.0 — integrated experimental build

Entry point: prototype-3.html on feature/content-engine-v1. Existing index.html and production main remain unchanged. To test locally, check out branch, run python -m http.server 8000 from repo root and open /prototype-3.html. GitHub Pages still serves existing production; this branch is not a deployed preview.

## Integrated
Four main tabs, six episodes, reading-position by paragraph with content revision guard, text size and system/light/dark theme, compact story deadline, both clock modes, messages, eight lesson drafts, 24 questions, spaced review, six labs/16 unique guided cases, real progress. Approved art slots remain pending; no substitute artwork. Additional artwork requires editor-approved placement anchors. Legacy circle lab remains accessible via old index.html, not yet redesigned.

## State
Single new key vp_app_30. Reads old vp_living_20 on first launch, never writes/deletes old keys. Old indexes map to stable episode IDs; two old yard completions kept separately. Prior diagnostic preview keys are not merged. Story, learning and guided-practice evidence remain separate. No cross-device sync or external notifications. Paragraph positions are local and discarded if story text changes. Storage failure is reported; unknown state version is not overwritten. Telegram SDK uses ready/expand and optional BackButton/safe-area hooks; actual WebView validation pending.

## Verification
Run node tests/content-engine.test.mjs, node tests/learning-engine.test.mjs, node tests/simulation-engine.test.mjs, node tests/app-state.test.mjs. 20 new app-state assertions executed against fetched modules. 10 smoke checks of interface logic executed with a minimal mocked DOM before the live-summary refresh patch; not a real browser, not visual or accessibility QA. The final app module syntax checked. Production index blob unchanged.

## Before deployment
Real browser and Telegram QA (320–430 CSS px, reader resume, back navigation, theme, large font, keyboard/focus, no overflow), visual review of all SVG, legal and instructor review of PDD, editorial review of chapter, approved assets with anchors, performance check, data backup/migration rehearsal. No certification or exam-readiness claims. Main merge/deployment requires approval.
