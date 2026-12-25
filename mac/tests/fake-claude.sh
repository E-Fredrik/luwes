#!/bin/bash
# Stands in for Claude Code. The draft picks the behaviour, so tests cost nothing.
input=$(cat)
say() { python3 -c 'import json,sys; print(json.dumps({"type":"result","is_error":sys.argv[2]=="1","stop_reason":sys.argv[3],"result":sys.argv[1]}))' "$1" "${2:-0}" "${3:-end_turn}"; }
case "$input" in
  *MASUK*) say "Not logged in · Please run /login" 1; exit 1 ;;
  *KUOTA*) say "You've hit your limit · resets 3pm" 1; exit 1 ;;
  *SAMPAH*) echo "bukan json"; exit 0 ;;
  *CRASH*) echo "segfault" >&2; exit 139 ;;
  *LAMA*) echo $$ > "${TMPDIR:-/tmp}/luwes-fake.pid"; exec sleep 60 ;;
  *BERISIK*) head -c 300000 /dev/zero | tr '\0' x >&2; say "Tetap selesai." ;;
  *KOSONG*) say "" ;;
  *PANJANG*) say "panjang ${#input}" 0 max_tokens ;;
  *) say "env=$(env | grep -c ANTHROPIC) pwd=$(ls -A | wc -l | tr -d ' ') tools=[$(printf '%s|' "$@" | grep -o 'tools||' )] second=$(grep -c 'CURRENT REWRITE' <<<"$input") args=$*" ;;
esac
