#!/usr/bin/env bash
# Final mix + mux:  bash mix.sh <video_silent.mp4> <vo.wav> <sfx.wav> <out.mp4> [music.mp3]
# VO on top, SFX under it, optional music ducked under the VO (sidechain), loudness -14 LUFS like the reference.
set -e
V="$1"; VO="$2"; SFX="$3"; OUT="$4"; MUS="$5"
if [ -n "$MUS" ]; then
  ffmpeg -v error -y -i "$V" -i "$VO" -i "$SFX" -stream_loop -1 -i "$MUS" -filter_complex \
  "[1:a]aresample=48000,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,volume=1.0,asplit=2[vo][key];\
   [2:a]aresample=48000,volume=0.55[sfx];\
   [3:a]aresample=48000,volume=0.22[mus];[mus][key]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=300[duck];\
   [vo][sfx][duck]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.0:LRA=9[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest "$OUT"
else
  ffmpeg -v error -y -i "$V" -i "$VO" -i "$SFX" -filter_complex \
  "[1:a]aresample=48000,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80[vo];\
   [2:a]aresample=48000,volume=0.55[sfx];[vo][sfx]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.0:LRA=9[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -shortest "$OUT"
fi
echo "-> $OUT"
