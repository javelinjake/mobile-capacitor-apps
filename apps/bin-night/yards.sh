#!/bin/sh
# Pictures of whole gardens: yards.sh /tmp/out.png 2 4 6 [at=6,2/12,2 wide=5.6]
out=$1; shift
cd "$(dirname "$0")/game" || exit 1
work=$(mktemp -d); nos=""; how=""
for word in "$@"; do case $word in *=*) how="$how $word" ;; *) nos="$nos $word" ;; esac; done
for no in $nos; do
	# shellcheck disable=SC2086
	xvfb-run -a -s "-screen 0 2500x1800x24" godot --audio-driver Dummy --rendering-driver opengl3_es --path . robot/yard_shot.tscn -- "$no" $how out="$work/$(printf %02d "$no").png" 2>&1 | grep -vE "DRI3|^$|^Godot|^OpenGL" &
	[ "$(jobs | wc -l)" -ge 4 ] && wait
done
wait
python3 -c "
import glob, sys
from PIL import Image
s = [Image.open(p) for p in sorted(glob.glob(sys.argv[1] + '/*.png'))]
o = Image.new('RGB', (max(i.width for i in s), sum(i.height for i in s)))
y = 0
for i in s: o.paste(i, (0, y)); y += i.height
if o.width > 2000: o = o.resize((2000, o.height * 2000 // o.width))
o.save(sys.argv[2])" "$work" "$out"
rm -r "$work"
