class_name Settings
extends RefCounted
## The seven switches, and two for playtests. They're kept apart from how you've done.

const PLACE := "user://settings.json"
const NAMES: Array[String] = ["sound", "buzz", "slow_night", "show_noise", "hop_for_me", "big_buttons", "left_handed", "any_garden", "show_frames"]

## Crickets, bins and a dog called Susan.
var sound := true
## When a light's about to come on.
var buzz := true
var slow_night := false
var show_noise := true
var hop_for_me := false
var big_buttons := false
var left_handed := false
## For playtests: every garden's open, and how fast the phone's drawing.
var any_garden := false
var show_frames := false
## Where the big buttons have been dragged to: how far across, out of one, and how far up from the bottom.
var spots: Dictionary[String, Vector2] = {}


func to_save() -> Dictionary:
	var kept := {}
	for name in NAMES:
		kept[name] = get(name)
	var places := {}
	for name in spots:
		places[name] = [spots[name].x, spots[name].y]
	kept["spots"] = places
	return kept


func open(kept: Dictionary) -> void:
	for name in NAMES:
		if kept.get(name) is bool:
			set(name, kept[name])
	spots.clear()
	var places := Kept.book(kept, "spots")
	for name: Variant in places:
		var at: Variant = places[name]
		if name is String and at is Array and at.size() == 2 and at.all(_is_number):
			spots[name] = Vector2(clampf(at[0], 0.0, 1.0), clampf(at[1], 0.0, 900.0))


static func _is_number(one: Variant) -> bool:
	return (one is float or one is int) and is_finite(one)
