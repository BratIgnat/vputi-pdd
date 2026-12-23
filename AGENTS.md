# В пути — release rules
- Preserve design, chapter text, learning behavior and existing storage keys unless explicitly requested.
- Keep audio, images, fonts and video as files; do not inline new Base64 data. Existing legacy HTML and inline fonts are unchanged.
- Never print media bytes, Base64 strings, full HTML/SVG or large files in tool output. Use paths, sizes, hashes, small targeted excerpts and bounded test summaries; pass bytes directly to upload APIs without logging.
- Run `bash scripts/check.sh` (Node 22+, Python 3, Playwright 1.51.0 and Chromium; optional CHROMIUM_PATH). Test failures block release. On authorized checkout, use `bash scripts/publish.sh` after commit to main; GitHub Pages deploys main automatically. For connector-only access, run the same checks, push atomically and run `python scripts/verify-pages.py`.
- After every tested update, publish at the existing GitHub Pages URL and verify exact files before reporting success. Report version, checks, any limitations and the link.
