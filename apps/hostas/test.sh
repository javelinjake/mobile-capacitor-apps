#!/bin/sh
# Runs every test, shared between four copies of Godot. From anywhere:
#   apps/hostas/test.sh          everything
#   apps/hostas/test.sh rules    one file
cd "$(dirname "$0")/game" || exit 1
work=$(mktemp -d)
for part in 1 2 3 4; do
	(godot --headless --fixed-fps 60 --path . tests/run.tscn -- part=$part/4 "$@" > "$work/$part" 2>&1; echo $? > "$work/$part.code") &
done
wait
cat "$work"/[1-4] | grep -v "^Godot\|^$\|  ok  "
grep -h " passed, " "$work"/[1-4] | awk '{passed += $1; failed += $3} END {print "All together: " passed " passed, " failed " failed"; exit failed || !passed}'
result=$?
rm -r "$work"
exit $result
