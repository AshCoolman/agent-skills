# agent-skills

Personal collection of skills for Claude Code and Codex. `install-skills.sh`
installs them as symlinks into both `~/.claude/skills` and `~/.codex/skills` by
default.

## Structure

- `global/` — skills installed by default
- `optional/` — skills installed on request only
- `docs/` — reference docs (see [docs/llms-guidance](docs/llms-guidance))

## Install

```bash
./install-skills.sh [--claude] [--codex] [--optional] [--dry-run] [--force]
```

With no target flag, skills are installed in both Claude Code and Codex. Use
`--claude` or `--codex` to install only there. Set `CLAUDE_SKILLS_DIR` or
`CODEX_SKILLS_DIR` to override the corresponding destination.

For a custom Codex destination, the installer records the path of skills with
bundled runtime helpers in `${CODEX_HOME:-~/.codex}/agent-skills-paths`, so
their helper commands continue to work after a one-shot override.

Add `--optional` to include the skills in `optional/`; they are otherwise never
installed. Platform variants and disabled markers apply to optional skills too.

Most skills are shared. When a skill needs platform-specific instructions, the
installer uses `global/<skill>/claude/` or `global/<skill>/codex/` in preference
to the shared skill directory for that destination. Add an empty
`<source>/<skill>/claude.disabled` or `codex.disabled` file when a skill is not
supported on that platform, where `<source>` is `global` or `optional`.

Each destination records the links managed by this installer in
`.agent-skills-managed`. Disabled-platform cleanup removes only those recorded
links (or links pointing at the current checkout), leaving unrelated links and
directories untouched.

See `install-skills.sh --help` for details.
