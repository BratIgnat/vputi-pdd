# В пути · Design System 3.0

Approved art direction: A+B+C (editorial base, cinematic scene transitions, restrained diary chronology). Ratios 60/25/15 are creative guidance, not component percentages.

## Source of truth
- design/tokens.json: semantic colors, typography, spacing, motion, target size.
- design/vputi.css: shared styles. No external font downloads, no CSS framework.
- design/contrast-report.json: calculated contrast of 15 semantic pairs in each theme. This is not a full accessibility audit.
- design-preview.html: interactive, isolated demonstration; serve repository root via HTTP on feature/content-engine-v1. Uses actual chapter text and bounded simulation data. No production progress writes. Sample progress and placeholder artwork are explicitly labelled.

## Principles
One dominant action per screen. Editorial serif for literary titles and prose; system sans for explanations and controls. Body 20px/1.7 with four reading sizes; do not reduce to fit. 44px target minimum as internal standard. Content width max 640px. Keep long passages on neutral backgrounds. Use cinematic contrast for short transitions only. Diary is chronology, not decorative tape or fake handwriting. Real-time deadline as short text; full calendar separate. No countdown seconds on home. Avoid nested cards and decorative badges.
Four main tabs: Today, Story, Practice, Progress. Reader suppresses bottom navigation and offers back and size controls. Maintain reading location and state in production integration. Theme explicit or system. Respect safe area, reduced motion and focus. Color paired with labels; semantic error and success. SVG diagrams must match explicit scenario conditions. Do not use generated artwork as authoritative road geometry.
## Component contract
vp-btn / primary / quiet / full; vp-label selectable option; vp-feedback success/error; vp-reader; vp-cinema and vp-diary; vp-meta, kicker; vp-nav; vp-media; vp-diagram; vp-progress; vp-section; vp-stack; vp-row. Use real buttons/links and labels; keyboard actions and aria-current/pressed where applicable. Show empty, loading, error, disabled, correct and incorrect states.
## Release gates
No changes to main, existing test previews, or engine data from this design step. Production integration will consume semantic styles and replace diagnostic screens after approval. No generated or unapproved illustration is substituted. Need rendered-browser QA at 320/375/390/430 CSS px, zoom and large text, light/dark, contrast of actual rendered components and diagrams, keyboard/screen reader, Telegram safe areas and performance. Need legal/instructor review of learning content, story canon verification, and verified artwork. No claim of WCAG certification. Preview is not a hosted public deployment. Typography choices and spacing are v3 defaults subject to testing.
