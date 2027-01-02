#!/bin/sh
# Looks for a way through gardens, four at a time. From anywhere:
#   apps/bin-night/solve.sh 2 8 14            says what it found
#   apps/bin-night/solve.sh 2 8 14 write      and saves the routes for the tests
#   apps/bin-night/solve.sh all bare          every bone, never mind the lights
#   apps/bin-night/solve.sh 30 keep=200       keeps more ways open at once. Slower, for when it can't find one
cd "$(dirname "$0")/game" || exit 1
numbers=""
rest=""
for word in "$@"; do
	case $word in
		all) numbers=$(seq 2 2 36) ;;
		[0-9]*) numbers="$numbers $word" ;;
		*) rest="$rest $word" ;;
	esac
done
echo $numbers | tr ' ' '\n' | xargs -P 4 -I{} godot --headless --path . solver/solve.tscn -- {} $rest | grep -v "^Godot\|^$"
if ls solver/found_*.json > /dev/null 2>&1; then
	python3 - <<'END'
import glob, json, re
ways = json.load(open("rules/ways.json"))
for path in glob.glob("solver/found_*.json"):
    ways[re.search(r"found_(\d+)", path)[1]] = json.load(open(path))
rows = ['\t"%s": %s' % (no, json.dumps(ways[no], separators=(",", ":"))) for no in sorted(ways, key=int)]
open("rules/ways.json", "w").write("{\n" + ",\n".join(rows) + "\n}\n")
END
	rm solver/found_*.json
fi
