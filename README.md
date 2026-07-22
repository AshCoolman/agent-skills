# agent-skills

Personal collection of Claude Code skills, installed via `install-skills.sh` as
symlinks into `~/.claude/skills`.

## Structure

- `global/` — skills installed by default
- `optional/` — skills installed on request only
- `docs/` — reference docs (see [docs/llms-guidance](docs/llms-guidance))

## Install

```bash
./install-skills.sh [--dry-run] [--force]
```

See `install-skills.sh --help` for details.
