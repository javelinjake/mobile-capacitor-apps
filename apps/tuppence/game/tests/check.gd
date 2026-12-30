class_name Check
extends Node3D
## What every test file starts from. A test is any function whose name starts with `test_`. It says
## what it found with `same`, `yes` and `near`, and `run.gd` does the counting.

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


## Lets the machine run. The tests are started so that this is as quick as the computer can manage.
func wait(seconds: float) -> void:
	for step in roundi(seconds * 60.0):
		await get_tree().physics_frame


## Random numbers that come out the same every time, so a failure on Tuesday is still there on Wednesday.
func seeded(number := 5) -> RandomNumberGenerator:
	var random := RandomNumberGenerator.new()
	random.seed = number
	return random


## A game on this machine, with these upgrades bought already.
func play_with(owned: Array[StringName] = [], machine := 0) -> Play:
	var play := Play.new(seeded())
	play.start_machine(machine)
	play.owned = owned
	return play


## What the first machine sells, less the one that breaks it. Or any other machine.
func all_but_last(machine := 0) -> Array[StringName]:
	var ids: Array[StringName] = []
	for upgrade: Dictionary in Machines.ALL[machine].upgrades.slice(0, -1):
		ids.append(upgrade.id)
	return ids
