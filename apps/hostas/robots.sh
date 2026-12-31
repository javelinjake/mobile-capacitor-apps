#!/bin/sh
# Sends pretend gardeners through summers, several at once. From anywhere:
#   apps/hostas/robots.sh many=40 from=1 to=10
# What it prints, and what else it takes, is at the top of game/robot/summers.gd.
cd "$(dirname "$0")/game" || exit 1
work=$(mktemp -d)
for who in good beginner tap fling,things,nothing; do
	godot --headless --path . robot/summers.tscn -- who=$who "$@" > "$work/$who" 2>&1 &
done
wait
grep -hv "^Godot\|^$" "$work"/*
rm -r "$work"
