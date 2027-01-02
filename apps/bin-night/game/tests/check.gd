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


## A night at this house number, with the fox stood here.
func stand(no: int, x: float, y := 0.0, on := &"") -> Night:
	var night := Night.new(Garden.number(Street.place(no)))
	night.x = x
	night.y = y
	night.on = on if on else night.garden.ground_at(x)
	return night


## A night in a garden made up for the test: flat grass, and whatever's in `with`.
func made_up(with := {}, x := 2.0) -> Night:
	var list := {
		"no": 0, "who": "", "wide": 30.0, "house": "ffffff", "ground": [[0, 30, "grass"]], "solid": [], "ledge": [],
		"bones": [[29.0, 9.0]], "lids": [], "shoe": [29.0, 9.0, ""],
	}
	list.merge(with, true)
	var night := Night.new(Garden.new(list))
	night.x = x
	night.y = 0.0
	night.on = night.garden.ground_at(x)
	return night


func run(night: Night, seconds: float, go := 0.0, sneak := false, jump := false) -> void:
	for i in roundi(seconds / Night.STEP):
		night.step(go, sneak, jump)


## How long it was until this was true, or -1 if it never was.
func until(night: Night, done: Callable, go := 0.0, sneak := false, jump := false, longest := 30.0) -> float:
	var from := night.time
	while night.time - from < longest and night.over == Night.Over.NOT_YET:
		night.step(go, sneak, jump)
		if done.call():
			return night.time - from
	return -1.0
