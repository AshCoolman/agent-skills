# Vendor runtime scripts into the repo, not `$HOME`

The four runtime scripts (`guard.mjs`, `sync.mjs`, `postedit.mjs`,
`build-manifest.mjs`) are copied into each adopting repo at
`<root>/.claude/scripts/blackbox/` by `init.mjs`. Hook bindings in the
committed `settings.json` reference them via `$CLAUDE_PROJECT_DIR`, never
`$HOME`. The skill at `~/.claude/skills/blackbox-add/` is an
installer; the runtime lives in the repo.

## Why this shape

The earlier design pointed hook commands at `$HOME/.claude/skills/...`.
A teammate cloning the repo without the skill installed got silent hook
no-ops: guards never denied, postedit never rebuilt, `BLACKBOX.md`
drifted from source on every commit. The enforcement was invisible
unless every contributor (and CI) installed the skill out-of-band.

Vendoring trades auto-propagation of skill updates for a self-contained
repo. The four scripts are zero-dependency plain Node ESM, ~600 lines
total — small enough to live in `.claude/` without ceremony. Updates
ride on a deliberate `init.mjs` re-run, which produces a reviewable diff
in the next PR.

Publishing as an npm dev-dep was considered and rejected: it adds
`pnpm install` to the critical path (CI cold starts, fresh clones), and
the scripts have no runtime dependency on anything beyond the Node
shipped with Claude Code itself.
