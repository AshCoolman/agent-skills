#!/usr/bin/env bash
# on-plan-approved.sh — set-destination plan-approval guard.
#
# Wire this as a PostToolUse hook matched to ExitPlanMode. It fires when a plan is
# approved (a "design decision landed"). If the project has a Destination, it asks
# the user's agent to run the destination-guard check; otherwise it stays silent.
#
# Registration (needs your approval — this edits settings.json, a config file):
#   "hooks": {
#     "PostToolUse": [
#       { "matcher": "ExitPlanMode",
#         "hooks": [ { "type": "command",
#           "command": "$HOME/.claude/skills/set-destination/hooks/on-plan-approved.sh" } ] }
#     ]
#   }
#
# Contract: exit 0 always. On no Destination, print nothing (silent no-op). On a
# Destination present, emit additionalContext instructing the session to run the
# destination-guard subagent against the just-approved plan. Advisory only — never
# blocks the plan.
set -euo pipefail

# The hook receives JSON on stdin; cwd tells us the project root.
input="$(cat 2>/dev/null || true)"
cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null || true)"
[ -n "$cwd" ] || cwd="$PWD"

dest_file="$cwd/specs/DESTINATION.md"

# Gate: no Destination set for this project -> do nothing, cost nothing.
if [ ! -f "$dest_file" ]; then
  exit 0
fi

# Destination exists: ask the session to run the guard. We inject an instruction
# rather than spawn the agent ourselves, so the check runs inside the session's
# own agent context (with the approved plan in view) and its verdict lands in the
# transcript for the user to see.
read -r -d '' ctx <<'EOF' || true
A plan was just approved and this project has a Destination (specs/DESTINATION.md).
Before implementing, run the `destination-guard` subagent to check the approved
plan against the Destination. Pass it the plan you just committed to. Surface its
verdict verbatim:
  - ALIGNED       -> note it and proceed.
  - DRIFT         -> stop and put its question to the user before building.
  - MAY_BE_INVALID -> stop; the Destination itself may need reconfiguring — put the
                     evidence to the user.
Do not skip this because the plan looks fine; the check is the point.
EOF

jq -n --arg ctx "$ctx" '{
  hookSpecificOutput: {
    hookEventName: "PostToolUse",
    additionalContext: $ctx
  }
}'
exit 0
