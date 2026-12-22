#!/bin/sh
# Cut a full-page screenshot of shots.html into one WebP per version, plus a contact sheet to look at.
#   docs/questions/cut.sh SCREENSHOT.png LIST OUT_DIR
# LIST holds window.shots.list, one "name,x,y,width,height" per line. Needs ImageMagick.
set -eu
shot=$1 list=$2 out=$3
mkdir -p "$out"
width=$(magick identify -format '%w' "$shot")
# The window is 1590 px wide, so this is 2 on a high-density screen.
scale=$((width / 1590))
[ "$scale" -ge 1 ] || { echo "Take the screenshot in a window 1590 px wide" >&2; exit 1; }
{ cat "$list"; echo; } | while IFS=, read -r name x y w h; do
    [ -n "$name" ] || continue
    magick "$shot" -crop "$((w * scale))x$((h * scale))+$((x * scale))+$((y * scale))" +repage -resize '1600x>' -quality 86 "$out/$name.webp"
done
magick montage "$out"/*.webp -geometry 640x400+6+6 -tile 3x -background '#999' "$out/../sheet.png" 2>/dev/null
echo "$out and $out/../sheet.png"
