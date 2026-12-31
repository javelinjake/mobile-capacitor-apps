class_name Check
extends Node3D
## What every test file starts from. A test is any function whose name starts with `test_`. It says what it found with
## `same`, `yes` and `near`, and `run.gd` does the counting.

var failures: Array[String] = []


func same(found: Variant, wanted: Variant, what: String) -> void:
	if found != wanted:
		failures.append("%s: wanted %s, found %s" % [what, wanted, found])


func yes(found: bool, what: String) -> void:
	if not found:
		failures.append(what)


func near(found: float, wanted: float, within: float, what: String) -> void:
	if absf(found - wanted) > within:
		failures.append("%s: wanted %s (give or take %s), found %s" % [what, wanted, within, found])


## A hole with him stood `deep` metres down it.
func hole_at(deep: float, seed_ := 7) -> Hole:
	var hole := Hole.new()
	add_child(hole)
	Thumbs.shaft(hole, deep)
	var game := Game.new(seed_)
	game.deepest = deep
	game.deep = deep
	hole.open(game)
	return hole

