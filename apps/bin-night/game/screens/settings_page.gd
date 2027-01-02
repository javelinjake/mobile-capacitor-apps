class_name SettingsPage
extends Page
## Seven switches, and the way to get back what you've bought.

const SWITCHES: Array[Array] = [
	["sound", "Sound", "Crickets, bins and a dog called Susan"],
	["buzz", "Buzz", "When a light’s about to come on"],
	["slow_night", "Slow night", "Lights and people take twice as long to notice"],
	["show_noise", "Show the noise", "Rings around everything you land on"],
	["hop_for_me", "Hop for me", "He jumps small gaps and steps by himself"],
	["big_buttons", "Bigger buttons", "And you can drag them where you like"],
	["left_handed", "Left-handed", "Swaps the arrows and the jump"],
]
const FOR_TESTING: Array[Array] = [
	["any_garden", "Every garden’s open", "For trying things out. Nothing’s bought"],
	["show_frames", "Show the frame rate", "How fast the phone’s drawing"],
]

var _said: Label
var _move: Button


func _ready() -> void:
	var inside := whole_page("Settings", main.close_page)
	inside.add_theme_constant_override("separation", 4)
	for one in SWITCHES:
		_switch(inside, one)
		if one[0] == "big_buttons":
			_move = Ui.button(inside, "Move the buttons", main.move_buttons, false)
			_move.visible = main.settings.big_buttons
	_gap(inside, 12)
	Ui.button(inside, "Get back what you bought", main.restore, false)
	_said = Ui.para(inside, "", 16, Ui.MOON)
	if main.shop.pretend:
		_gap(inside, 8)
		Ui.label(inside, "Only in test builds", 18, Ui.MOON, Ui.bold)
		for one in FOR_TESTING:
			_switch(inside, one)
	_gap(inside, 8)
	Ui.para(inside, "No accounts, and nothing’s collected. Paw prints count with any of these on. Nobody’s checking.", 15)
	_gap(inside, 16)


func _switch(inside: Node, one: Array) -> void:
	inside.add_child(Switch.new(one[1], one[2], main.settings.get(one[0]), func(on: bool) -> void:
		main.settings.set(one[0], on)
		_move.visible = main.settings.big_buttons
		main.settings_changed()))


func _gap(inside: Node, high: int) -> void:
	var gap := Control.new()
	gap.custom_minimum_size.y = high
	inside.add_child(gap)


func say(what: String) -> void:
	_said.text = what


func back() -> bool:
	main.close_page()
	return true
