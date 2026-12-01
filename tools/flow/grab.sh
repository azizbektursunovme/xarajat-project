#!/usr/bin/env bash
# grab.sh <name> [out_dir]: after clicking Download in Google Flow, wait for the newest finished file in Downloads
# (a .tmp held by the app's save dialog, or a saved .jpg/.png/.mp4) and copy it to <out_dir>/<name>.jpg|.mp4.
# The Claude app's browser pane opens a save dialog that Claude cannot click; the finished bytes are already in
# Downloads as a .tmp, so this copies them and the dialog can simply be cancelled.
D="${DOWNLOADS:-$HOME/Downloads}"
OUT="${2:-marketing/instagram/flow}"
M="${TMPDIR:-/tmp}/flow-grab.marker"
[ -f "$M" ] || touch -d '-1 hour' "$M"
mkdir -p "$OUT"
for i in $(seq 1 150); do
  f=$(find "$D" -maxdepth 1 -type f \( -name '*.tmp' -o -name '*.jpg' -o -name '*.jpeg' -o -name '*.png' -o -name '*.mp4' \) -newer "$M" -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
  if [ -n "$f" ]; then
    s1=$(stat -c %s "$f"); sleep 1.5; s2=$(stat -c %s "$f" 2>/dev/null || echo 0)
    if [ "$s1" = "$s2" ] && [ "$s1" -gt 50000 ]; then
      if python -c "from PIL import Image; Image.open(r'$f').verify()" 2>/dev/null; then
        cp "$f" "$OUT/$1.jpg"; touch "$M"
        python -c "from PIL import Image; im=Image.open(r'$OUT/$1.jpg'); print('$1', im.format, im.size)"
        exit 0
      elif head -c 12 "$f" | grep -q "ftyp"; then
        cp "$f" "$OUT/$1.mp4"; touch "$M"; echo "$1 mp4 $s1 bytes"; exit 0
      fi
    fi
  fi
  sleep 1
done
echo "TIMEOUT $1"; exit 1
