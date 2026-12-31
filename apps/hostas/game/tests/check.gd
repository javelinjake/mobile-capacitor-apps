class_name Check
extends Node
## What every test file starts from. A test is any function whose name starts with `test_`. It says what it
## found with `same`, `yes` and `near`, and `run.gd` does the counting.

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


## A summer that's got to this night, with every plant whole.
func on_night(night: int, luck := 3) -> Summer:
	var summer := Summer.new(luck)
	summer.night = night
	summer._new_bed()
	return summer


## Lights out with nobody coming but who a test puts in.
func quiet(summer: Summer) -> Night:
	var night := summer.lights_out()
	night.empty()
	return night


## Puts a slug down in a night and lets it make up its mind from there.
func slug(night: Night, at: Vector2, kind: StringName = &"grey") -> Slug:
	var made := night.arrive(kind)
	night.put_down(made, at)
	return made


## Puts something out for nothing, there already.
func put(summer: Summer, what: StringName, at: Vector2, plant := -1) -> Placed:
	var made := Placed.new(what, at, plant)
	made.fresh = false
	summer.out.append(made)
	return made


func run(night: Night, seconds: float) -> void:
	for i in roundi(seconds / Night.STEP):
		night.step()


func mean(numbers: Array) -> float:
	return numbers.reduce(func(sum: float, one: float) -> float: return sum + one, 0.0) / numbers.size()
