"""Run the unmodified release checks. Keep raw output private and out of chat."""
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def summarize(log):
    counts = {}
    markers = []
    with log.open(encoding="utf-8", errors="replace") as stream:
        for line_no, line in enumerate(stream, 1):
            line = re.sub(r"\x1b\[[0-9;]*m", "", line[:256]).strip()
            node = re.fullmatch(r"(?:#|ℹ) (tests|pass|fail|skipped|cancelled|todo) (\d{1,10})", line)
            browser = re.fullmatch(r"BROWSER_CHECKS=(\d{1,10})", line)
            if node:
                counts["node." + node[1]] = node[2]
            if browser:
                counts["browser"] = browser[1]
            if line.startswith(("not ok ", "✖ ", "Traceback ", "AssertionError", "Error:", "FAIL ")):
                markers.append(str(line_no))
    print(" ".join(f"{key}={value}" for key, value in counts.items()) or "No test totals found")
    if markers:
        print("Diagnostic lines (last 8):", ", ".join(markers[-8:]))


def main():
    log = Path(tempfile.mkdtemp(prefix="vputi-check-")) / "checks.log"
    print(f"Log: {log}", flush=True)
    start = time.monotonic()
    with log.open("wb") as out:
        result = subprocess.run(["bash", "scripts/check.sh"], cwd=ROOT,
                                stdout=out, stderr=subprocess.STDOUT)
    code = result.returncode
    print(f"exit={code} elapsed={time.monotonic() - start:.2f}s bytes={log.stat().st_size}")
    summarize(log)
    return code if code >= 0 else 128 - code


if __name__ == "__main__":
    sys.exit(main())
