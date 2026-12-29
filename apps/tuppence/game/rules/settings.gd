class_name Settings
extends RefCounted
## What the player has chosen. Kept with the game's save.

## Something other than the settings page changed one.
signal told

const NAMES: Array[String] = ["coin_sounds", "arcade_noise", "vibration", "shake", "calm_lights", "hold_to_drop", "show_frames", "earn_faster"]

var coin_sounds := true
var arcade_noise := true
var vibration := true
var shake := true
var calm_lights := false
var hold_to_drop := false
## Playtest only.
var show_frames := false
var earn_faster := false


func to_save() -> Dictionary:
	var kept := {}
	for name in NAMES:
		kept[name] = get(name)
	return kept


func from_save(kept: Dictionary) -> void:
	for name in NAMES:
		if kept.get(name) is bool:
			set(name, kept[name])


## The phone asks for less movement: calm lights and no shake, unless the player says otherwise later.
func be_calm() -> void:
	calm_lights = true
	shake = false
