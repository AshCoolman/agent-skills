#!/usr/bin/env bash
# build.sh — compile skill-candidacy.ts to standalone hook binaries.
#
# Two modes:
#
#   ./build.sh              Local: build ONE native binary for this machine,
#                           named plain "skill-candidacy" (what settings.json
#                           points at). Prefers bun, falls back to deno.
#
#   ./build.sh --release    CI: cross-compile all published targets into
#                           ./dist/ as skill-candidacy-<os>-<arch>. Requires
#                           bun. CI signs these with a build-provenance
#                           attestation and publishes them as release assets;
#                           the installer downloads + attestation-verifies them.
#
# The binary is platform-specific and gitignored — never committed. Run the
# local mode once per machine, or let install-skills.sh fetch a prebuilt one.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$DIR/skill-candidacy.ts"

# Published targets. Keep in sync with .github/workflows/build-hooks.yml and
# the platform detection in install-skills.sh.
# ponytail: linux-x64/darwin-x64 use bun's default (AVX2) build; if a user on a
# pre-2013 / VM CPU reports "Illegal instruction", add the -baseline variants.
TARGETS=(
  "darwin-arm64"
  "darwin-x64"
  "linux-x64"
  "linux-arm64"
)

build_release() {
  command -v bun >/dev/null 2>&1 || { echo "error: --release needs bun" >&2; exit 1; }
  local dist="$DIR/dist"
  rm -rf "$dist"
  mkdir -p "$dist"
  for t in "${TARGETS[@]}"; do
    echo "compiling bun-$t → dist/skill-candidacy-$t"
    bun build --compile --target="bun-$t" "$SRC" --outfile="$dist/skill-candidacy-$t"
  done
  # Integrity is provided by GitHub build-provenance attestation (signed in CI,
  # verified by the installer with `gh attestation verify`) — NOT by a checksum
  # manifest, which gives no guarantee when shipped from the same release.
  echo "done: $dist"
  ls -l "$dist"
}

build_local() {
  local out="$DIR/skill-candidacy"
  if command -v bun >/dev/null 2>&1; then
    echo "building with bun → $out"
    bun build --compile "$SRC" --outfile "$out"
  elif command -v deno >/dev/null 2>&1; then
    echo "building with deno → $out"
    deno compile --allow-read --allow-env --output "$out" "$SRC"
  else
    echo "error: neither bun nor deno found — install one, or let install-skills.sh download a prebuilt binary" >&2
    exit 1
  fi
  chmod +x "$out"
  echo "done: $out"
}

case "${1:-}" in
  --release) build_release ;;
  "")        build_local ;;
  *)         echo "usage: build.sh [--release]" >&2; exit 2 ;;
esac
