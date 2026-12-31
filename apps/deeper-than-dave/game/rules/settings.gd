class_name Settings
extends RefCounted
## What somebody's turned on and off. Kept apart from the hole, so starting again doesn't change them.

const PATH := "user://settings.cfg"
## Each switch: its name here, what it says, a line about it, and how it starts.
const SWITCHES: Array = [
	["sound", "Sound", "", true],
	["buzz", "Buzzing", "The phone, not Dave.", true],
	["shake", "Camera shake", "", true],
	["eyes", "Seeing through his eyes", "Turn it off if it makes you queasy.", true],
	["tap", "Tap to dig", "Tap once to start and again to stop, instead of holding.", false],
	["left", "Left-handed", "Puts the buttons on the other side.", false],
	["numbers", "Frame rate", "For playtests.", false],
]

signal changed

var on := {}


func _init() -> void:
	for each: Array in SWITCHES:
		on[each[0]] = each[3]


func turn(what: String, to: bool) -> void:
	on[what] = to
	changed.emit()
	save()


func save() -> void:
	var file := ConfigFile.new()
	for what: String in on:
		file.set_value("settings", what, on[what])
	file.save(PATH)


func open() -> void:
	var file := ConfigFile.new()
	if file.load(PATH) != OK:
		return
	for what: String in on:
		var was: Variant = file.get_value("settings", what, on[what])
		if was is bool:
			on[what] = was
	changed.emit()
