#!/bin/bash
# Tests the real app window with a stand-in for Claude Code. Needs ./build-app.sh debug first.
cd "$(dirname "$0")"
chmod +x fake-claude.sh
ANTHROPIC_API_KEY=must-not-leak LUWES_CLAUDE="$PWD/fake-claude.sh" LUWES_TEST="$PWD/fake.js" LUWES_FILE="$PWD/../../e2e/files/essay.pdf" \
  ../Luwes-debug.app/Contents/MacOS/Luwes 2>/dev/null > ../.build/test.log
cat ../.build/test.log
grep -q '^ok ' ../.build/test.log && ! grep -qE 'FAIL|TEST ERROR' ../.build/test.log
