#!/usr/bin/env bash
# install-skills.sh — install/update skills into Claude Code and Codex skill
# directories as symlinks, install-if-needed style.
#
# For each selected skill it compares the source `version:`
# (frontmatter) against whatever is currently at each destination's <name>:
#   - absent            -> symlink it in            (INSTALL)
#   - symlink, older    -> relink to ./global       (UPDATE)
#   - real dir, older   -> back up, then symlink     (REPLACE, backup kept)
#   - up to date        -> leave alone               (OK)
# Only selected skills are touched; other destination entries are never read or
# modified.
#
# Usage:
#   ./install-skills.sh [--claude] [--codex] [--optional] [--dry-run] [--force]
#     (with no target flag, installs to both Claude Code and Codex)
#     --claude    install only to ~/.claude/skills (or $CLAUDE_SKILLS_DIR)
#     --codex     install only to ~/.codex/skills (or $CODEX_SKILLS_DIR)
#     --optional  include skills in ./optional (not installed by default)
#     --dry-run   print what would happen, change nothing
#     --force     reinstall even when versions match (re-points to ./global)
set -euo pipefail

DRY_RUN=0
FORCE=0
INSTALL_CLAUDE=0
INSTALL_CODEX=0
INSTALL_OPTIONAL=0
for arg in "$@"; do
  case "$arg" in
    --claude)  INSTALL_CLAUDE=1 ;;
    --codex)   INSTALL_CODEX=1 ;;
    --optional) INSTALL_OPTIONAL=1 ;;
    --dry-run) DRY_RUN=1 ;;
    --force)   FORCE=1 ;;
    -h|--help) sed -n '2,22p' "$0"; exit 0 ;;
    *) printf 'unknown flag: %s\n' "$arg" >&2; exit 2 ;;
  esac
done

# Installing everywhere is the default. Specifying either target makes the
# selection explicit, so `--claude --codex` remains available to scripts.
if [ "$INSTALL_CLAUDE" = 0 ] && [ "$INSTALL_CODEX" = 0 ]; then
  INSTALL_CLAUDE=1
  INSTALL_CODEX=1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GLOBAL_SOURCE_DIR="$SCRIPT_DIR/global"
OPTIONAL_SOURCE_DIR="$SCRIPT_DIR/optional"
SOURCE_DIRS=("$GLOBAL_SOURCE_DIR")
if [ "$INSTALL_OPTIONAL" = 1 ]; then
  SOURCE_DIRS+=("$OPTIONAL_SOURCE_DIR")
fi
CLAUDE_DEST_DIR="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
CLAUDE_SETTINGS_FILE="${CLAUDE_SETTINGS_FILE:-$HOME/.claude/settings.json}"
CODEX_DEST_DIR="${CODEX_SKILLS_DIR:-$HOME/.codex/skills}"
CODEX_PATH_REGISTRY="${CODEX_HOME:-$HOME/.codex}/agent-skills-paths"

[ -d "$GLOBAL_SOURCE_DIR" ] || { printf 'no source dir: %s\n' "$GLOBAL_SOURCE_DIR" >&2; exit 1; }
[ "$INSTALL_OPTIONAL" != 1 ] || [ -d "$OPTIONAL_SOURCE_DIR" ] || {
  printf 'no optional source dir: %s\n' "$OPTIONAL_SOURCE_DIR" >&2; exit 1;
}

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

# Register the hook as a UserPromptSubmit hook in Claude Code's settings.json.
# Idempotent: any existing entry whose command mentions skill-candidacy counts
# as registered. Other settings are preserved; a backup is kept on write.
register_hook() {
  local settings="$CLAUDE_SETTINGS_FILE"
  # Point at the installed skill link (stable across checkouts), not the repo.
  local cmd="$CLAUDE_DEST_DIR/challenge/hooks/skill-candidacy"
  [ "$CLAUDE_DEST_DIR" = "$HOME/.claude/skills" ] && cmd='$HOME/.claude/skills/challenge/hooks/skill-candidacy'

  if ! command -v jq >/dev/null 2>&1; then
    echo "jq not found; register the hook manually in $settings:" >&2
    echo "  hooks.UserPromptSubmit[].hooks[] = {\"type\":\"command\",\"command\":\"$cmd\"}" >&2
    return 1
  fi

  [ -f "$settings" ] || { mkdir -p "$(dirname "$settings")"; printf '{}\n' > "$settings"; }
  if ! jq empty "$settings" 2>/dev/null; then
    echo "$settings is not valid JSON; not registering hook." >&2
    return 1
  fi

  if jq -e '[.hooks.UserPromptSubmit[]?.hooks[]?.command // empty]
            | any(test("skill-candidacy"))' "$settings" >/dev/null; then
    echo "hook registered: $settings"
    return 0
  fi

  local tmp
  tmp="$(mktemp "$settings.XXXXXX")"
  if jq --arg cmd "$cmd" \
      '.hooks.UserPromptSubmit = ((.hooks.UserPromptSubmit // [])
         + [{"hooks": [{"type": "command", "command": $cmd}]}])' \
      "$settings" > "$tmp"; then
    cp "$settings" "$settings.bak"
    mv "$tmp" "$settings"
    echo "registered UserPromptSubmit hook in $settings (backup: $settings.bak)"
  else
    rm -f "$tmp"
    echo "failed to update $settings; hook not registered." >&2
    return 1
  fi
}

# version: from a SKILL.md frontmatter; empty string if the file or key is absent.
# `|| true` keeps a no-match grep from tripping set -e/pipefail.
get_ver() {
  [ -f "$1" ] || { printf ''; return 0; }
  grep -m1 -E '^[[:space:]]*version:' "$1" 2>/dev/null \
    | sed -E 's/^[[:space:]]*version:[[:space:]]*//; s/["'"'"']//g' \
    | tr -d '[:space:]' || true
}

# ver_gt A B -> true when A is a strictly newer semver than B (sort -V).
ver_gt() {
  [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -n1)" = "$1" ]
}

run() {
  if [ "$DRY_RUN" = 1 ]; then
    printf '   [dry-run]'
    printf ' %q' "$@"
    printf '\n'
  else
    "$@"
  fi
}

# Track only links created or confirmed by this installer. A registry is needed
# because an arbitrary user link can have the same directory shape as a former
# checkout of this repository.
managed_link_registry() {
  printf '%s/.agent-skills-managed\n' "$1"
}

record_managed_skill_link() {
  local dest_dir="$1" skill_name="$2" link_target="$3" registry registry_tmp
  [ "$DRY_RUN" != 1 ] || return 0

  registry="$(managed_link_registry "$dest_dir")"
  registry_tmp="$(mktemp "$dest_dir/.agent-skills-managed.XXXXXX")"
  if [ -f "$registry" ]; then
    awk -F= -v key="$skill_name" '$1 != key' "$registry" >"$registry_tmp"
  fi
  printf '%s=%s\n' "$skill_name" "$link_target" >>"$registry_tmp"
  mv "$registry_tmp" "$registry"
}

is_recorded_managed_skill_link() {
  local dest_dir="$1" skill_name="$2" link_target="$3" registry
  registry="$(managed_link_registry "$dest_dir")"
  [ -f "$registry" ] || return 1
  awk -F= -v key="$skill_name" -v target="$link_target" \
    '$1 == key && substr($0, index($0, "=") + 1) == target { found = 1 } END { exit !found }' \
    "$registry"
}

forget_managed_skill_link() {
  local dest_dir="$1" skill_name="$2" registry registry_tmp
  [ "$DRY_RUN" != 1 ] || return 0

  registry="$(managed_link_registry "$dest_dir")"
  [ -f "$registry" ] || return 0
  registry_tmp="$(mktemp "$dest_dir/.agent-skills-managed.XXXXXX")"
  awk -F= -v key="$skill_name" '$1 != key' "$registry" >"$registry_tmp"
  mv "$registry_tmp" "$registry"
}

# Some Codex skills need to invoke bundled helpers after installation. Record
# their destination so a one-shot CODEX_SKILLS_DIR override remains durable.
record_codex_skill_path() {
  local skill_name="$1" skill_path="$2" registry_dir registry_tmp
  [ "$DRY_RUN" != 1 ] || return 0

  registry_dir="$(dirname "$CODEX_PATH_REGISTRY")"
  mkdir -p "$registry_dir"
  registry_tmp="$(mktemp "$registry_dir/agent-skills-paths.XXXXXX")"
  if [ -f "$CODEX_PATH_REGISTRY" ]; then
    awk -F= -v key="$skill_name" '$1 != key' "$CODEX_PATH_REGISTRY" >"$registry_tmp"
  fi
  printf '%s=%s\n' "$skill_name" "$skill_path" >>"$registry_tmp"
  mv "$registry_tmp" "$CODEX_PATH_REGISTRY"
}

install_destination() {
  local label="$1" dest_dir="$2" platform="$3" backup_dir stamp
  local n_install=0 n_update=0 n_replace=0 n_remove=0 n_ok=0
  local source_dir src selected_src name src_skill src_ver target link_to cur cur_ver

  if [ "$DRY_RUN" != 1 ]; then
    mkdir -p "$dest_dir"
  fi
  backup_dir="$dest_dir/.backups"
  stamp="$(date +%Y%m%d-%H%M%S)"

  printf 'target: %s\n' "$label"
  printf 'dest:   %s%s\n\n' "$dest_dir" "$([ "$DRY_RUN" = 1 ] && echo '   (DRY RUN)')"

  for source_dir in "${SOURCE_DIRS[@]}"; do
    for src in "$source_dir"/*/; do
    src="${src%/}"
    name="$(basename "$src")"
    if [ -f "$src/$platform.disabled" ]; then
      target="$dest_dir/$name"
      if [ -L "$target" ]; then
        cur="$(readlink "$target")"
        if [ "$cur" = "$src" ] || [ "$cur" = "$src/claude" ] || [ "$cur" = "$src/codex" ] || \
           is_recorded_managed_skill_link "$dest_dir" "$name" "$cur"; then
          printf '%-28s REMOVE   (%s unsupported; managed link)\n' "$name" "$label"
          run rm "$target"
          forget_managed_skill_link "$dest_dir" "$name"
          n_remove=$((n_remove+1))
        else
          printf '%-28s skip (%s unsupported; existing link left alone)\n' "$name" "$label"
        fi
      elif [ -d "$target" ]; then
        printf '%-28s skip (%s unsupported; existing dir left alone)\n' "$name" "$label"
      else
        printf '%-28s skip (%s unsupported)\n' "$name" "$label"
      fi
      continue
    fi
    selected_src="$src"
    # A platform override is a complete installable skill directory at
    # <source>/<name>/<platform>/. A <platform>.disabled marker skips the skill.
    # Shared skills continue to use global/<name>/.
    if [ -f "$src/$platform/SKILL.md" ]; then
      selected_src="$src/$platform"
    fi
    src_skill="$selected_src/SKILL.md"
    [ -f "$src_skill" ] || { printf '%-28s skip (no SKILL.md)\n' "$name"; continue; }

    src_ver="$(get_ver "$src_skill")"; src_ver="${src_ver:-0.0.0}"
    target="$dest_dir/$name"
    link_to="$selected_src"       # absolute symlink target

    # Already a symlink to our source: only act on version bump (or --force).
    if [ -L "$target" ]; then
      cur="$(readlink "$target")"
      cur_ver="$(get_ver "$target/SKILL.md")"; cur_ver="${cur_ver:-0.0.0}"
      if [ "$cur" = "$link_to" ] && [ "$FORCE" != 1 ] && ! ver_gt "$src_ver" "$cur_ver"; then
        printf '%-28s ok       (v%s, linked)\n' "$name" "$src_ver"
        record_managed_skill_link "$dest_dir" "$name" "$link_to"
        if [ "$platform" = "codex" ] && [ "$name" = "migrate-to-pnpm" ]; then
          record_codex_skill_path "$name" "$target"
        fi
        n_ok=$((n_ok+1)); continue
      fi
      printf '%-28s UPDATE   v%s -> v%s\n' "$name" "$cur_ver" "$src_ver"
      run rm "$target"
      run ln -s "$link_to" "$target"
      record_managed_skill_link "$dest_dir" "$name" "$link_to"
      if [ "$platform" = "codex" ] && [ "$name" = "migrate-to-pnpm" ]; then
        record_codex_skill_path "$name" "$target"
      fi
      n_update=$((n_update+1)); continue
    fi

    # Real directory in place: compare versions, back up, then symlink.
    if [ -d "$target" ]; then
      cur_ver="$(get_ver "$target/SKILL.md")"; cur_ver="${cur_ver:-}"
      if [ "$FORCE" != 1 ] && [ -n "$cur_ver" ] && ! ver_gt "$src_ver" "$cur_ver"; then
        printf '%-28s ok       (installed v%s >= source v%s, dir left as-is)\n' "$name" "$cur_ver" "$src_ver"
        if [ "$platform" = "codex" ] && [ "$name" = "migrate-to-pnpm" ]; then
          record_codex_skill_path "$name" "$target"
        fi
        n_ok=$((n_ok+1)); continue
      fi
      printf '%-28s REPLACE  dir(v%s) -> symlink v%s  [backup: .backups/%s-%s]\n' \
        "$name" "${cur_ver:-none}" "$src_ver" "$name" "$stamp"
      run mkdir -p "$backup_dir"
      run mv "$target" "$backup_dir/$name-$stamp"
      run ln -s "$link_to" "$target"
      record_managed_skill_link "$dest_dir" "$name" "$link_to"
      if [ "$platform" = "codex" ] && [ "$name" = "migrate-to-pnpm" ]; then
        record_codex_skill_path "$name" "$target"
      fi
      n_replace=$((n_replace+1)); continue
    fi

    # Nothing there: clean install.
    printf '%-28s INSTALL  v%s\n' "$name" "$src_ver"
    run ln -s "$link_to" "$target"
    record_managed_skill_link "$dest_dir" "$name" "$link_to"
    if [ "$platform" = "codex" ] && [ "$name" = "migrate-to-pnpm" ]; then
      record_codex_skill_path "$name" "$target"
    fi
    n_install=$((n_install+1))
    done
  done

  printf '\nsummary (%s): %d installed, %d updated, %d replaced, %d removed, %d up-to-date%s\n\n' \
    "$label" "$n_install" "$n_update" "$n_replace" "$n_remove" "$n_ok" \
    "$([ "$DRY_RUN" = 1 ] && echo '  (nothing changed — dry run)')"
}

printf 'sources: %s\n\n' "${SOURCE_DIRS[*]}"
[ "$INSTALL_CLAUDE" = 1 ] && install_destination "Claude Code" "$CLAUDE_DEST_DIR" "claude"
[ "$INSTALL_CODEX" = 1 ] && install_destination "Codex" "$CODEX_DEST_DIR" "codex"

# Ensure the challenge skill's hook binary exists (build/download/skip), then
# register it in Claude Code's settings. Never touches anything in dry-run.
if [ "$DRY_RUN" != 1 ] && [ "$INSTALL_CLAUDE" = 1 ]; then
  printf '\n'
  if ensure_hook_binary; then
    register_hook || true
  fi
elif [ "$DRY_RUN" = 1 ] && [ "$INSTALL_CLAUDE" = 1 ]; then
  printf '\n   [dry-run] would ensure hook binary and register it in %s\n' "$CLAUDE_SETTINGS_FILE"
fi
