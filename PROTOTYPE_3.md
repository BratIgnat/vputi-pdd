# Prototype 3.0 — integrated experimental build

Entry point: prototype-3.html on feature/content-engine-v1. Existing index.html and production main remain unchanged. To test locally, check out branch, run python -m http.server 8000 from repo root and open /prototype-3.html. GitHub Pages still serves existing production; this branch is not a deployed preview.

## Integrated
Four main tabs, six episodes, reading-position by paragraph with content revision guard, text size and system/light/dark theme, compact story deadline, both clock modes, messages, eight lesson drafts, 24 questions, spaced review, six labs/16 unique guided cases, real progress. The branch previews seven chapter illustrations in their matching scenes. Five illustration slots remain pending. Legacy circle lab remains accessible via old index.html, not yet redesigned.

## State
Single new key vp_app_30. Reads old vp_living_20 on first launch, never writes/deletes old keys. Old indexes map to stable episode IDs; two old yard completions kept separately. Prior diagnostic preview keys are not merged. Story, learning and guided-practice evidence remain separate. No cross-device sync or external notifications. Paragraph positions are local and discarded if story text changes. Storage failure is reported; unknown state version is not overwritten. Telegram SDK uses ready/expand and optional BackButton/safe-area hooks; actual WebView validation pending.

## Verification
Run node tests/content-engine.test.mjs, node tests/learning-engine.test.mjs, node tests/simulation-engine.test.mjs, node tests/app-state.test.mjs. 20 new app-state assertions executed against fetched modules. 10 smoke checks of interface logic executed with a minimal mocked DOM before the live-summary refresh patch; not a real browser, not visual or accessibility QA. The final app module syntax checked. Production index blob unchanged.

## QA Studio 1.0

Run the Chromium smoke suite with Python Playwright:

```sh
python -m pip install playwright
python -m playwright install chromium
python -m http.server 8000
```

In a second terminal, run `python tests/prototype-browser.py`. Use `--chromium /path/to/chromium` to supply a local executable and `--url` to test another preview.

The suite covers navigation, reading resume after reload, episode unlock, dark mode, large text, calendar modes, question feedback, a guided lab, progress and due reviews at 320, 390 and 430 CSS px. It checks keyboard focus and screen overflow. A separate scenario verifies Telegram SDK calls against a simulated WebApp.

| Defect | Resolution |
| --- | --- |
| A fresh episode opened scrolled past the title and reader controls. | Start at the top when the saved paragraph is zero. Restore later paragraphs by their original index. |
| Back from reader settings led to Today. | Return to the episode from both the screen's back button and the Telegram BackButton. |
| Finishing an episode or advancing an exercise left keyboard focus on the document body. | Focus the main content after rendering the next screen. |

## Before deployment
Real-device Telegram WebView validation, manual visual and accessibility review (including all SVG), legal and instructor review of PDD, editorial review of the chapter and illustrated placements, five remaining illustrations, performance check, data backup/migration rehearsal. No certification or exam-readiness claims. Main merge/deployment requires approval.
