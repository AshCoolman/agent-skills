#!/usr/bin/env bash
# Post-process a recorded walkthrough: convert webm -> mp4 (QuickTime/Slack/
# browser-playable), then extract verification frames spread over the ACTUAL
# duration. Run this after the video spec passes; then Read the frames to confirm
# the overlay drew (step 7 of the skill).
#
#   bash references/postprocess.sh test-results/<...>/video.webm artifacts/<flow>-video
#
# Both steps below encode a bug this script exists to prevent — see the comments.
set -euo pipefail

webm="${1:?usage: postprocess.sh <video.webm> [out-dir]}"
out="${2:-artifacts/walkthrough-video}"
mkdir -p "$out/frames"
cp "$webm" "$out/"
mp4="$out/$(basename "${webm%.webm}").mp4"

if ! command -v ffmpeg >/dev/null; then
  echo "ffmpeg absent — delivering webm only: $out/$(basename "$webm")"
  exit 0
fi

# Convert. -g 25 -keyint_min 25 -sc_threshold 0 forces a keyframe every second.
# Without it libx264 emits ~7 keyframes across a 60s clip, so scrubbing the first
# few seconds snaps back to the intro-card keyframe and the video reads as "stuck
# on the first slide."
ffmpeg -y -i "$webm" -c:v libx264 -profile:v high -pix_fmt yuv420p \
  -g 25 -keyint_min 25 -sc_threshold 0 -movflags +faststart -an "$mp4"

# Extract 8 frames spread over the REAL duration. A fixed timestamp list
# (e.g. 2 9 16 24 32 39) only covers ~45s and misses every later step on a
# multi-minute video, so scale to the measured duration instead.
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$mp4")
for i in $(seq 1 8); do
  t=$(printf '%.0f' "$(echo "$d*$i/9" | bc -l)")
  ffmpeg -y -ss "$t" -i "$mp4" -frames:v 1 "$out/frames/f${i}.png"
done

printf 'mp4=%s\nframes=%s (8 frames over %.0fs)\n' "$mp4" "$out/frames" "$d"
