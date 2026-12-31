class_name Settings
extends RefCounted
## The seven switches, and two for playtests. They're kept apart from the garden, so starting again leaves
## them alone.

const PLACE := "user://settings.json"
const NAMES: Array[String] = ["sound", "buzz", "tap_to_throw", "slow_night", "outlines", "toy_cars", "left_handed", "show_flick", "show_frames"]

## Crickets, munching and a hedgehog.
var sound := true
## When you pick one up.
var buzz := true
var tap_to_throw := false
var slow_night := false
var outlines := false
var toy_cars := false
var left_handed := false
## For playtests: how fast the last flick was, and how fast the phone's drawing.
var show_flick := true
var show_frames := false


func to_save() -> Dictionary:
	var kept := {}
	for name in NAMES:
		kept[name] = get(name)
	return kept


func open(kept: Dictionary) -> void:
	for name in NAMES:
		if kept.get(name) is bool:
			set(name, kept[name])
