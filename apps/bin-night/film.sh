#!/bin/sh
# Pictures of gardens being played: film.sh /tmp/out 2 8 20 [at=1,2,3 every=1 size=390x844]. One picture each.
out=$1; shift
cd "$(dirname "$0")/game" || exit 1
mkdir -p "$out"; nos=""; how=""
for word in "$@"; do case $word in *=*) how="$how $word" ;; *) nos="$nos $word" ;; esac; done
for no in $nos; do
	# shellcheck disable=SC2086
	xvfb-run -a -s "-screen 0 2500x1800x24" timeout 170 godot --fixed-fps 30 --audio-driver Dummy --rendering-driver opengl3_es --path . robot/film.tscn -- "$no" $how out="$out/$(printf %02d "$no").png" 2>&1 | grep -vE "DRI3|^$|^Godot|^OpenGL" &
	[ "$(jobs | wc -l)" -ge 4 ] && wait
done
wait
