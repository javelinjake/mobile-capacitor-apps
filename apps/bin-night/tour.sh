#!/bin/sh
# Pictures of every screen: tour.sh /tmp/out [stops=title,play size=390x844 no=8 at=3/6 left_handed=1 …].
out=$1; shift
cd "$(dirname "$0")/game" || exit 1
mkdir -p "$(dirname "$out")"
xvfb-run -a -s "-screen 0 2500x1800x24" timeout 170 godot --fixed-fps 30 --audio-driver Dummy --rendering-driver opengl3_es --path . robot/tour.tscn -- out="$out" "$@" 2>&1 | grep -vE "DRI3|^$|^Godot|^OpenGL"
