#!/bin/sh
# Runs every test, shared between four copies of Godot. From anywhere:
#   apps/bin-night/test.sh          everything
#   apps/bin-night/test.sh fox      one file
# A script error counts as a failure, whatever the tests say.
cd "$(dirname "$0")/game" || exit 1
work=$(mktemp -d)
for part in 1 2 3 4; do
	(godot --headless --fixed-fps 60 --path . tests/run.tscn -- part=$part/4 "$@" > "$work/$part" 2>&1; echo $? > "$work/$part.code") &
done
wait
cat "$work"/[1-4] | grep -v "^Godot\|^$\|  ok  \| passed, \|leaked at exit\|at: cleanup\|at: ~RID"
grep -h " passed, " "$work"/[1-4] | awk '{passed += $1; failed += $3} END {print "All together: " passed " passed, " failed " failed"; exit failed || !passed}'
result=$?
# With one file there may be less than four copies' worth, and a copy with nothing to do says so by failing.
if [ $# -eq 0 ]; then
	for part in 1 2 3 4; do [ "$(cat "$work/$part.code")" = 0 ] || result=1; done
fi
if grep -q "SCRIPT ERROR" "$work"/[1-4]; then echo "and there were script errors"; result=1; fi
rm -r "$work"
exit $result
