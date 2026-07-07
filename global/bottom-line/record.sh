#!/usr/bin/env bash
# record.sh — snapshot the last N exchanges of the active Claude Code transcript
# into ~/.claude/bottom-line-requests/<timestamp>.md, then print the file path.
#
# "Exchange" = a human text turn plus the assistant text turns that follow it.
# Assistant thinking blocks and all tool calls/results are omitted on purpose:
# the record is for a low-context human to read, not a full replay.
set -euo pipefail

N="${1:-3}"
case "$N" in ''|*[!0-9]*) echo "bottom-line: first arg must be a number of exchanges (got '$N'); using 3" >&2; N=3 ;; esac
out_dir="$HOME/.claude/bottom-line-requests"
mkdir -p "$out_dir"

# Active transcript = the .jsonl named after THIS session's id. Claude Code
# exports CLAUDE_CODE_SESSION_ID and names the transcript file <session-id>.jsonl,
# so this binds to the live conversation deterministically. Do NOT guess from $PWD:
# the cwd-to-dir encoding differs from a naive '/'->'-', so the guess essentially
# never matched and the script silently fell back to the newest transcript of some
# OTHER project — pulling an unrelated conversation. That was the bug.
transcript=""
if [ -n "${CLAUDE_CODE_SESSION_ID:-}" ]; then
  transcript="$(find "$HOME/.claude/projects" -name "$CLAUDE_CODE_SESSION_ID.jsonl" 2>/dev/null | head -1 || true)"
fi

# Fallback ONLY if the session id is unset/unfound: newest transcript in a project
# dir whose name contains the current repo's folder name. Never a blind
# newest-across-ALL-projects (that is exactly the cross-project leak above).
if [ -z "$transcript" ]; then
  repo_root="$(git rev-parse --show-toplevel 2>/dev/null || echo "$PWD")"
  for d in "$HOME"/.claude/projects/*"${repo_root##*/}"*; do
    [ -d "$d" ] || continue
    cand="$(ls -t "$d"/*.jsonl 2>/dev/null | head -1 || true)"
    [ -n "$cand" ] && { transcript="$cand"; break; }
  done
fi
[ -n "$transcript" ] || { echo "bottom-line: no transcript found (CLAUDE_CODE_SESSION_ID unset and no repo-matched transcript)" >&2; exit 1; }

stamp="$(date +%Y%m%d-%H%M%S)"
out="$out_dir/$stamp.md"

{
  echo "# Bottom-line request — $stamp"
  echo
  echo "_Source: \`$transcript\`_"
  echo "_Last $N exchanges; human + assistant text only (thinking and tool calls omitted)._"
  echo
  jq -rs --argjson n "$N" '
    [ .[]
      | select(.type == "user" or .type == "assistant")
      | { role: .type,
          text: ( .message.content
                  | if   type == "string" then .
                    elif type == "array"  then ([ .[] | select(.type == "text") | .text ] | join("\n\n"))
                    else "" end ) }
      | select(.text != null and (.text | length) > 0)
      # Drop harness/command-wrapper turns (model switches, slash-command echoes,
      # injected reminders) so the window counts real human exchanges.
      | select(.text | test("^[[:space:]]*<(local-command-stdout|command-name|command-message|command-args|local-command-caveat|system-reminder)"; "i") | not)
    ]
    # Drop the trailing /bottom-line command turn if present.
    | (if (length > 0 and .[-1].role == "user"
           and (.[-1].text | test("^[[:space:]]*/?bottom-line|command-name>[[:space:]]*/?bottom-line"; "i")))
         then .[:-1] else . end)
    # Window: from the Nth-from-last human turn to the end.
    | . as $all
    | [ range(0; ($all | length)) | select($all[.].role == "user") ] as $u
    | (if ($u | length) >= $n then $u[($u | length) - $n] else 0 end) as $start
    | $all[$start:]
    | map((if .role == "user" then "## Human\n\n" else "## Assistant\n\n" end) + .text)
    | join("\n\n---\n\n")
  ' "$transcript"
} > "$out"

echo "$out"
