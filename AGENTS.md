# В пути — release rules
- Preserve design, chapter text, learning behavior and existing storage keys unless explicitly requested.
- Keep audio, images, fonts and video as files; do not inline new Base64 data. Existing legacy HTML and inline fonts are unchanged.
- Never print media bytes, Base64 strings, full HTML/SVG or large files in tool output. Use paths, sizes, hashes, small targeted excerpts and bounded test summaries; pass bytes directly to upload APIs without logging.
- Run `bash scripts/check.sh` (Node 22+, Python 3, Playwright 1.51.0 and Chromium; optional CHROMIUM_PATH). Test failures block release. On authorized checkout, use `bash scripts/publish.sh` after commit to main; GitHub Pages deploys main automatically. For connector-only access, run the same checks, push atomically and run `python scripts/verify-pages.py`.
- After every tested update, publish at the existing GitHub Pages URL and verify exact files before reporting success. Report version, checks, any limitations and the link.

## Рабочий процесс
- Перед каждым этапом выполни [правила экономной работы](docs/efficient-work.md#перед-каждым-этапом) — план, переиспользование, срок, превью и проверки.
- Перед задачей выбери маршрут в [указателе знаний](docs/knowledge-index.md). Открой только нужные строки и фрагменты источников. Не загружай весь указатель, архивы или историю в контекст. В отчёте кратко назови применённые наработки и конкретное решение или проверку, на которые повлияла каждая.
- Для работы на ноутбуке выбирай [локальные инструменты Astra](docs/knowledge-index.md#astra) по задаче. Не переустанавливай их. Не засчитывай эмуляцию Telegram за физический тест, а сверку текста правил за приёмку преподавателем.
- При существенной UX/UI-задаче открой [Open UI](design/interaction-references.md). Изучи DESIGN.md и кадры 1–2 реальных взаимодействий. Проверь мобильный экран, фокус, reduced motion и возврат в сюжет. Дай ссылки и объясни решения.
- Группируй независимые операции, читай нужные фрагменты, сохраняй краткий итог этапа. Для объёмного вывода, полного прогона или передачи работы открой [методы SoL-Pi](docs/efficient-work.md). `python scripts/check-compact.py` запускает штатный `bash scripts/check.sh` с полным локальным журналом.
