#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --test tests/*.test.mjs
python -u tests/browser.py
python -u tests/chapter-reader.py
