class_name SettingsScreen
extends Page
## Switches, and starting again.

signal start_again

var settings: Settings
var about := ""
var _sure := false


func _init() -> void:
	super()
	title = "Settings"


func fill() -> void:
	for each: Array in Settings.SWITCHES:
		list.add_child(_switch(each[0], each[1], each[2]))
	list.add_child(Style.gap(8))
	if _sure:
		list.add_child(Style.words("That fills the hole in and gives everything back to the ground. There's no undoing it.", 17, Style.CREAM))
		var pair := Style.row(10)
		var yes := Chunky.make("Fill it in", "", Color("#c9382f"), 56, 17)
		var no := Chunky.make("Leave it", "", Style.YELLOW, 56, 17)
		for button: Chunky in [no, yes]:
			button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			pair.add_child(button)
		yes.pressed.connect(func() -> void: start_again.emit())
		no.pressed.connect(_ask.bind(false))
		list.add_child(pair)
	else:
		var again := Chunky.make("Start a new hole", "", Style.CARD, 56, 17)
		again.pressed.connect(_ask.bind(true))
		list.add_child(again)
	var small := Style.words(about, 14, Style.QUIET, 500)
	list.add_child(small)


func _ask(sure: bool) -> void:
	_sure = sure
	refill()


func _switch(what: String, words: String, line: String) -> Control:
	var card := Button.new()
	card.focus_mode = Control.FOCUS_NONE
	card.mouse_filter = Control.MOUSE_FILTER_PASS
	card.custom_minimum_size = Vector2(0, 62 if line == "" else 76)
	for state: String in ["normal", "hover", "pressed", "hover_pressed"]:
		card.add_theme_stylebox_override(state, Style.sheet(Style.CARD, 18))
	var inside := Style.row(12)
	inside.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	inside.offset_left = 16
	inside.offset_right = -14
	card.add_child(inside)
	var text := Style.column(-1)
	text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	text.add_child(Style.words(words, 18, Style.WHITE, 700))
	if line != "":
		text.add_child(Style.words(line, 14, Style.QUIET))
	inside.add_child(text)
	var knob := Control.new()
	knob.custom_minimum_size = Vector2(58, 34)
	knob.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inside.add_child(knob)
	knob.draw.connect(func() -> void:
		var on: bool = settings.on[what]
		knob.draw_style_box(Style.sheet(Style.YELLOW if on else Style.DARK, 17), Rect2(0, 0, 58, 34))
		knob.draw_circle(Vector2(41 if on else 17, 17), 13, Style.DARK if on else Style.QUIET, true, -1, true))
	card.pressed.connect(func() -> void:
		settings.turn(what, not settings.on[what])
		knob.queue_redraw())
	return card
