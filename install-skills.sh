#!/usr/bin/env bash
# install-skills.sh — install/update the skills in ./global into ~/.claude/skills
# as symlinks, install-if-needed style.
#
# For each skill under ./global/<name>/SKILL.md it compares the source `version:`
# (frontmatter) against whatever is currently at ~/.claude/skills/<name>:
#   - absent            -> symlink it in            (INSTALL)
#   - symlink, older    -> relink to ./global       (UPDATE)
#   - real dir, older   -> back up, then symlink     (REPLACE, backup kept)
#   - up to date        -> leave alone               (OK)
# Only skills present in ./global are touched; the other ~/.claude/skills entries
# are never read or modified.
#
# Usage:
#   ./install-skills.sh [--dry-run] [--force]
#     --dry-run   print what would happen, change nothing
#     --force     reinstall even when versions match (re-points to ./global)
set -euo pipefail

DRY_RUN=0
FORCE=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --force)   FORCE=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) printf 'unknown flag: %s\n' "$arg" >&2; exit 2 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$SCRIPT_DIR/global"
DEST_DIR="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
BACKUP_DIR="$DEST_DIR/.backups"

[ -d "$SOURCE_DIR" ] || { printf 'no source dir: %s\n' "$SOURCE_DIR" >&2; exit 1; }

# version: from a SKILL.md frontmatter; empty string if the file or key is absent.
# `|| true` keeps a no-match grep from tripping set -e/pipefail.
get_ver() {
  [ -f "$1" ] || { printf ''; return 0; }
  grep -m1 -E '^version:' "$1" 2>/dev/null \
    | sed -E 's/^version:[[:space:]]*//; s/["'"'"']//g' \
    | tr -d '[:space:]' || true
}

# ver_gt A B -> true when A is a strictly newer semver than B (sort -V).
ver_gt() {
  [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -n1)" = "$1" ]
}

run() {
  if [ "$DRY_RUN" = 1 ]; then printf '   [dry-run] %s\n' "$*"; else eval "$*"; fi
}

mkdir -p "$DEST_DIR"
stamp="$(date +%Y%m%d-%H%M%S)"
n_install=0 n_update=0 n_replace=0 n_ok=0

printf 'source: %s\n' "$SOURCE_DIR"
printf 'dest:   %s%s\n\n' "$DEST_DIR" "$([ "$DRY_RUN" = 1 ] && echo '   (DRY RUN)')"

for src in "$SOURCE_DIR"/*/; do
  name="$(basename "$src")"
  src_skill="$src/SKILL.md"
  [ -f "$src_skill" ] || { printf '%-28s skip (no SKILL.md)\n' "$name"; continue; }

  src_ver="$(get_ver "$src_skill")"; src_ver="${src_ver:-0.0.0}"
  target="$DEST_DIR/$name"
  link_to="$SOURCE_DIR/$name"   # absolute symlink target

  # Already a symlink to our source: only act on version bump (or --force).
  if [ -L "$target" ]; then
    cur="$(readlink "$target")"
    cur_ver="$(get_ver "$target/SKILL.md")"; cur_ver="${cur_ver:-0.0.0}"
    if [ "$cur" = "$link_to" ] && [ "$FORCE" != 1 ] && ! ver_gt "$src_ver" "$cur_ver"; then
      printf '%-28s ok       (v%s, linked)\n' "$name" "$src_ver"; n_ok=$((n_ok+1)); continue
    fi
    printf '%-28s UPDATE   v%s -> v%s\n' "$name" "$cur_ver" "$src_ver"
    run "rm \"$target\""
    run "ln -s \"$link_to\" \"$target\""
    n_update=$((n_update+1)); continue
  fi

  # Real directory in place: compare versions, back up, then symlink.
  if [ -d "$target" ]; then
    cur_ver="$(get_ver "$target/SKILL.md")"; cur_ver="${cur_ver:-}"
    if [ "$FORCE" != 1 ] && [ -n "$cur_ver" ] && ! ver_gt "$src_ver" "$cur_ver"; then
      printf '%-28s ok       (installed v%s >= source v%s, dir left as-is)\n' "$name" "$cur_ver" "$src_ver"
      n_ok=$((n_ok+1)); continue
    fi
    printf '%-28s REPLACE  dir(v%s) -> symlink v%s  [backup: .backups/%s-%s]\n' \
      "$name" "${cur_ver:-none}" "$src_ver" "$name" "$stamp"
    run "mkdir -p \"$BACKUP_DIR\""
    run "mv \"$target\" \"$BACKUP_DIR/$name-$stamp\""
    run "ln -s \"$link_to\" \"$target\""
    n_replace=$((n_replace+1)); continue
  fi

  # Nothing there: clean install.
  printf '%-28s INSTALL  v%s\n' "$name" "$src_ver"
  run "ln -s \"$link_to\" \"$target\""
  n_install=$((n_install+1))
done

printf '\nsummary: %d installed, %d updated, %d replaced, %d up-to-date%s\n' \
  "$n_install" "$n_update" "$n_replace" "$n_ok" \
  "$([ "$DRY_RUN" = 1 ] && echo '  (nothing changed — dry run)')"
