#!/bin/sh
# Takes pictures of shapes side by side: shoot.sh /tmp/out.png size high from shape shape ...
out=$1; size=$2; high=$3; from=$4; shift 4
cd "$(dirname "$0")/game" || exit 1
work=$(mktemp -d)
i=10
for what in "$@"; do
	xvfb-run -a godot --audio-driver Dummy --rendering-driver opengl3_es --path . robot/glance.tscn -- "$what" out="$work/$i.png" size="$size" high="$high" from="$from" 2>&1 | grep -E "^ERROR|SCRIPT|   at:" | head -5 &
	i=$((i + 1))
	[ $((i % 4)) -eq 0 ] && wait
done
wait
python3 - "$work" "$out" <<'END'
import glob, sys
from PIL import Image
shots = [Image.open(p) for p in sorted(glob.glob(sys.argv[1] + "/*.png"))]
w, h = shots[0].size
across = min(3, len(shots))
sheet = Image.new("RGB", (w * across, h * -(-len(shots) // across)))
for i, shot in enumerate(shots):
    sheet.paste(shot, (i % across * w, i // across * h))
if sheet.width > 2000:
    sheet = sheet.resize((2000, sheet.height * 2000 // sheet.width))
sheet.save(sys.argv[2])
END
rm -r "$work"
