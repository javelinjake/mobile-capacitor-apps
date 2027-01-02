class_name Game
extends RefCounted
## Everything that's kept: how you've done at each house, whose shoes you've got, and whether you've bought the
## rest of the street. `Shelf` puts it on the phone and gets it back.

const VERSION := 1

## The most paw prints you've had at each house, or -1 if you've never got over the far fence.
var best: Array[int] = []
var shoes: Array[bool] = []
## Bought the other fifteen.
var bought := false
## It comes up by itself once, after number 6, and never again unless you ask.
var asked := false
## Little bits of help that only need saying once.
var told: Array[String] = []


func _init() -> void:
	best.resize(Street.many())
	best.fill(-1)
	shoes.resize(Street.many())


func to_save() -> Dictionary:
	var paws := {}
	var had := []
	for place in Street.many():
		if best[place] >= 0:
			paws[str(Street.no(place))] = best[place]
		if shoes[place]:
			had.append(Street.no(place))
	return {"version": VERSION, "paws": paws, "shoes": had, "bought": bought, "asked": asked, "told": told.duplicate()}


static func from_save(kept: Dictionary) -> Game:
	var made := Game.new()
	var paws := Kept.book(kept, "paws")
	for place in Street.many():
		made.best[place] = clampi(int(Kept.number(paws, str(Street.no(place)), -1.0)), -1, 3)
	for one: Variant in Kept.list(kept, "shoes"):
		if (one is float or one is int) and is_finite(one) and Street.place(int(one)) >= 0:
			made.shoes[Street.place(int(one))] = true
	made.bought = Kept.yes(kept, "bought")
	made.asked = Kept.yes(kept, "asked")
	for one: Variant in Kept.list(kept, "told"):
		if one is String:
			made.told.append(one)
	return made


## Whether you can go in yet. The next house opens once you've been over the far fence of the one before, with
## however much you got.
func is_open(place: int) -> bool:
	return not is_for_sale(place) and (place == 0 or best[place - 1] >= 0 or best[place] >= 0)


func is_for_sale(place: int) -> bool:
	return not bought and not Street.is_free(place)


## Where you've got to: the first one you haven't been through, or the last one there is.
func next_up() -> int:
	for place in Street.many():
		if best[place] < 0:
			return place
	return Street.many() - 1


## Writes down how it went. True if it's better than you've done before.
func went(place: int, night: Night) -> bool:
	if night.over != Night.Over.AWAY:
		return false
	var better := night.paws() > best[place]
	best[place] = maxi(best[place], night.paws())
	shoes[place] = shoes[place] or night.shoe
	return better


func shoes_had() -> int:
	return shoes.count(true)


func paws_had() -> int:
	var all := 0
	for one in best:
		all += maxi(0, one)
	return all


## True the first time, and never again.
func tell_once(what: String) -> bool:
	if what in told:
		return false
	told.append(what)
	return true
