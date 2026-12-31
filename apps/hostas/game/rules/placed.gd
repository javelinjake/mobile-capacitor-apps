class_name Placed
extends RefCounted
## One thing you've put out.

var what: StringName
var at: Vector2
## The plant a copper ring goes round, or -1.
var plant := -1
## Nights left in it.
var left := 1
## Nights it's been there already.
var nights_in := 0
## How much of it's been eaten, how many are in it, or how scuffed it is.
var used := 0.0
## Put out this evening, so you can still have your money back.
var fresh := true


func _init(new_what: StringName, new_at: Vector2, new_plant := -1) -> void:
	what = new_what
	at = new_at
	plant = new_plant
	left = Things.ALL[what].nights


func has_frog() -> bool:
	return what == &"pond" and nights_in >= Things.FROG_AFTER


func to_save() -> Dictionary:
	return {"what": String(what), "x": at.x, "y": at.y, "plant": plant, "left": left, "nights_in": nights_in, "used": used, "fresh": fresh}


## Null if it isn't something this version knows about.
static func from_save(kept: Dictionary) -> Placed:
	var name := StringName(str(kept.get("what", "")))
	if name not in Things.ALL:
		return null
	var made := Placed.new(name, Vector2(Kept.number(kept, "x"), Kept.number(kept, "y")), int(Kept.number(kept, "plant", -1)))
	made.left = maxi(1, int(Kept.number(kept, "left", 1)))
	made.nights_in = int(Kept.number(kept, "nights_in"))
	made.used = Kept.number(kept, "used")
	made.fresh = Kept.yes(kept, "fresh")
	return made
