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

# --- skill-candidacy hook binary (challenge skill) --------------------------
# The challenge skill ships a UserPromptSubmit hook compiled to a standalone
# binary. If no bun/node/deno is present to build it, offer the user a verified
# download or a compile-from-source path. Security-sensitive (obtains an
# executable wired as an every-prompt hook): route 1 is attestation-verified,
# route 2 compiles from this repo's source, and non-interactive contexts skip.
REPO="AshCoolman/agent-skills"
HOOK_DIR="$SCRIPT_DIR/global/challenge/hooks"
HOOK_BIN="$HOOK_DIR/skill-candidacy"

detect_target() {
  local os arch
  case "$(uname -s)" in
    Darwin) os=darwin ;;
    Linux)  os=linux ;;
    *) return 1 ;;
  esac
  case "$(uname -m)" in
    arm64|aarch64) arch=arm64 ;;
    x86_64|amd64)  arch=x64 ;;
    *) return 1 ;;
  esac
  printf '%s-%s\n' "$os" "$arch"
}

download_verified_binary() {
  local target="$1"
  local asset="skill-candidacy-$target"

  if ! command -v gh >/dev/null 2>&1; then
    echo "route 1 needs the gh CLI (github.com/cli/cli). Use route 2, or install gh." >&2
    return 1
  fi

  local tmp
  tmp="$(mktemp -d)"
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" RETURN

  # Pin the explicit `latest` tag — CI publishes a rolling PRErelease, which
  # GitHub never auto-marks as "Latest", so a bare `gh release download` could
  # resolve to a different (or no) release.
  echo "downloading $asset from the 'latest' release of $REPO ..." >&2
  if ! gh release download latest --repo "$REPO" --pattern "$asset" --dir "$tmp"; then
    echo "download failed." >&2
    return 1
  fi

  echo "verifying GitHub build-provenance attestation ..." >&2
  # --signer-workflow pins the attestation to THIS repo's build-hooks.yml, not
  # just the repo — without it, any attestation-minting workflow in the repo
  # would satisfy --repo. --source-ref pins the build to main, so a binary
  # attested from any other branch/tag is rejected (the release is auto-
  # published on push to main; only main-built binaries are acceptable).
  # --deny-self-hosted-runners is defense-in-depth.
  if ! gh attestation verify "$tmp/$asset" \
        --repo "$REPO" \
        --signer-workflow "$REPO/.github/workflows/build-hooks.yml" \
        --source-ref "refs/heads/main" \
        --deny-self-hosted-runners; then
    echo "ATTESTATION VERIFICATION FAILED -- refusing to install." >&2
    return 1
  fi

  mkdir -p "$HOOK_DIR"
  mv "$tmp/$asset" "$HOOK_BIN"
  chmod +x "$HOOK_BIN"
  echo "installed attestation-verified binary: $HOOK_BIN" >&2
}

compile_with_downloaded_bun() {
  echo "installing bun (official installer, over TLS) then compiling from source ..." >&2
  if ! curl -fsSL https://bun.sh/install | bash >&2; then
    echo "bun install failed." >&2
    return 1
  fi
  export PATH="$HOME/.bun/bin:$PATH"
  "$HOOK_DIR/build.sh"
}

ensure_hook_binary() {
  if [ -x "$HOOK_BIN" ]; then
    echo "hook binary present: $HOOK_BIN"
    return 0
  fi

  if command -v bun >/dev/null 2>&1 || command -v deno >/dev/null 2>&1; then
    echo "building skill-candidacy hook from source with your local runtime..."
    "$HOOK_DIR/build.sh"
    return $?
  fi

  local target
  if ! target="$(detect_target)"; then
    echo "unsupported platform ($(uname -sm)); build manually: $HOOK_DIR/build.sh" >&2
    return 1
  fi

  # No runtime AND no interactive terminal: never silently download+run. Skip.
  if [ ! -t 0 ] || [ ! -r /dev/tty ]; then
    echo "no bun/node/deno and non-interactive; skipping hook install." >&2
    echo "  build later with: $HOOK_DIR/build.sh" >&2
    return 1
  fi

  cat >&2 <<EOF

  +-- skill-candidacy hook: no bun/node/deno found --------------------------+
  | The hook that flags "/skill" usage in your prompts is a compiled binary. |
  | You have no local runtime to build it. Detected platform: $target
  |                                                                          |
  | SECURITY -- read before choosing:                                        |
  | (1) DOWNLOADS AND RUNS AN EXECUTABLE from GitHub release $REPO, wired as |
  |     a UserPromptSubmit hook (runs on EVERY prompt). It is verified with  |
  |     GitHub build-provenance attestation (gh attestation verify): the     |
  |     signature is tied to GitHub's identity and this repo's CI workflow,  |
  |     out-of-band from the asset -- a tampered binary fails verification.  |
  |     You are still trusting this repo's release pipeline.                 |
  | (2) DOWNLOADS BUN (official installer, over TLS) and compiles the binary |
  |     from the .ts source in this repo. You trust bun.sh's installer and   |
  |     the bun project -- the same class of trust, moved to a third party.  |
  +--------------------------------------------------------------------------+

  1) Download the attestation-verified prebuilt binary from the release
  2) Download bun and compile from this repo's source
  3) Skip -- do not install this hook

EOF
  printf '  choose [1/2/3]: ' >&2
  local choice=""
  read -r choice </dev/tty || { echo "no input; skipping." >&2; return 1; }

  case "$choice" in
    1) download_verified_binary "$target" ;;
    2) compile_with_downloaded_bun ;;
    *) echo "skipped hook install." >&2; return 1 ;;
  esac
}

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

# Ensure the challenge skill's hook binary exists (build/download/skip). Never
# touches anything in dry-run.
if [ "$DRY_RUN" != 1 ]; then
  printf '\n'
  ensure_hook_binary || true
fi
