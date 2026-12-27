#!/usr/bin/env bash
# ./export.sh crusty|triple|chicken|choose   -> out/<name>.mp4
# Needs: node + playwright (chromium), ffmpeg, python3 with numpy + scipy
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in
  crusty) page=film.html; dur=30; wav=audio.wav ;;
  triple) page='ads.html?ad=a'; dur=20; wav=aa.wav ;;
  chicken) page='ads.html?ad=b'; dur=20; wav=ab.wav ;;
  choose) page='ads.html?ad=c'; dur=20; wav=ac.wav ;;
  *) echo "usage: $0 crusty|triple|chicken|choose" >&2; exit 1 ;;
esac
name=$1; n=$((dur * 30)); q=$((n / 4)); work=out/$name
rm -rf "$work"; mkdir -p "$work"
pids=()
for i in 0 1 2 3; do
  end=$(( i == 3 ? n : (i + 1) * q ))
  PAGE="$page" node render.js "$work/frames" $((i * q)) "$end" & pids+=($!)
done
(cd "$work" && python3 "../../audio/$name.py") & pids+=($!)
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -framerate 30 -i "$work/frames/%04d.jpg" -i "$work/$wav" \
  -vf "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709" \
  -af "aresample=192000,volume=-0.5dB,alimiter=limit=0.7:level=false:attack=1:release=40,aresample=48000" \
  -c:v libx264 -preset fast -crf 16 -profile:v high -level 4.1 -g 30 -c:a aac -b:a 320k -t "$dur" -movflags +faststart "out/$name.mp4"
echo "out/$name.mp4"
