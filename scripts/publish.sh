#!/usr/bin/env bash
# For an authenticated checkout. Run only on main, after committing intended changes.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(git branch --show-current)" == main ]] || { echo "Switch to main"; exit 1; }
[[ -z "$(git status --porcelain --untracked-files=normal)" ]] || { echo "Commit changes first"; exit 1; }
bash scripts/check.sh
git push origin main
python scripts/verify-pages.py
