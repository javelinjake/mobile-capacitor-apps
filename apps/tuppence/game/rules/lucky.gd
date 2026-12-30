class_name Lucky
extends RefCounted
## Your lucky 2p, with your initials scratched on it. It goes in like any other, pays more when it comes
## out, and comes straight back to your hand. It can't be lost: if it goes down the side, Dad finds it.

## More than this many lines and you can't read it anyway.
const MOST_LINES := 40
const MOST_POINTS := 60

## Each scratch is a line of points, from -1 to 1 across the coin.
var scratches: Array[PackedVector2Array] = []
## You've been asked. Not the same as having scratched anything: some people just want to play.
var asked := false
## In your hand, so it's the next one you drop.
var in_hand := true


func add(line: PackedVector2Array) -> void:
	if line.size() > 1 and scratches.size() < MOST_LINES:
		scratches.append(line.slice(0, MOST_POINTS))


## What Dad does if you'd rather not: a cross.
func mark_with_a_cross() -> void:
	scratches = [PackedVector2Array([Vector2(-0.32, -0.36), Vector2(0.30, 0.34)]), PackedVector2Array([Vector2(0.34, -0.30), Vector2(-0.34, 0.32)])]


## Takes it out of your hand to drop. False if it's in the machine.
func take() -> bool:
	if not in_hand or not asked:
		return false
	in_hand = false
	return true


func hand_back() -> void:
	in_hand = true


func to_save() -> Dictionary:
	var lines := scratches.map(func(line: PackedVector2Array) -> Array:
		var flat := []
		for at in line:
			flat.append_array([snappedf(at.x, 0.001), snappedf(at.y, 0.001)])
		return flat)
	return {"asked": asked, "scratches": lines}


func from_save(kept: Variant) -> void:
	if kept is not Dictionary:
		return
	asked = SaveGame.yes(kept, "asked")
	for flat: Variant in SaveGame.list(kept, "scratches"):
		if flat is not Array or not flat.all(func(one: Variant) -> bool: return one is float or one is int):
			continue
		var line := PackedVector2Array()
		for i in range(0, flat.size() - 1, 2):
			line.append(Vector2(clampf(flat[i], -1, 1), clampf(flat[i + 1], -1, 1)))
		add(line)
