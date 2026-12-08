#!/usr/bin/env bash
# Run the PRIVATE official engine against a disposable copy of the exact app commit.
# Requires owner-authorized gh login; never put its token or skills in public git.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PIN="dce46e08c9643d4cf5db05b5cfd85981cb5f4aa3"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
gh repo clone hameed366/Hameed-Math-AI-Engine "$TMP/engine" -- --branch v2.3.0 --depth 1
test "$(git -C "$TMP/engine" rev-parse HEAD)" = "$PIN"
git -C "$ROOT" worktree add --detach "$TMP/app" HEAD
cleanup() { git -C "$ROOT" worktree remove --force "$TMP/app" || true; rm -rf "$TMP"; }
trap cleanup EXIT
bash "$TMP/engine/install.sh" --target project --dir "$TMP/app" --pin v2.3.0
bash "$TMP/engine/install.sh" --verify --target project --dir "$TMP/app"
cd "$TMP/app"
P=.agents/skills
mkdir -p "$ROOT/reports"
export PYTHONDONTWRITEBYTECODE=1
# Install browser dependency in the temporary checkout's environment before running.
python3 "$P/auto-debugger/scripts/eng_memory.py" check . --exclude .claude --exclude .agents > "$ROOT/reports/engine-memory.txt" || true
python3 "$P/auto-debugger/scripts/bug_log.py" check . > "$ROOT/reports/engine-bugs.txt" || true
python3 "$P/architecture/scripts/feature_snapshot.py" snapshot . > "$ROOT/reports/engine-feature-current.json"
set +e
python3 "$P/quality-gate/scripts/run_checks.py" . --require lint,test,e2e,build
Q=$?
cp quality-report.json quality-report.md "$ROOT/reports/" 2>/dev/null || true
python3 "$P/release-engine/scripts/release_check.py" . --build-dir dist --json "$ROOT/reports/engine-release.json"
R=$?
set -e
test "$Q" = 0 && test "$R" = 0
