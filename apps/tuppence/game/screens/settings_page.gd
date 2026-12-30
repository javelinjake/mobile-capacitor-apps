class_name SettingsPage
extends Page
## Sound, lights and how dropping works. Everything saves as you change it. The last part is only for playtests.

signal changed
signal start_again_asked
signal words_asked(page: String)
## For playtests: go straight to a machine, or make something happen.
signal machine_asked(number: int)
signal nudge_asked(what: String)

var _settings: Settings
var _list := VBoxContainer.new()
var _sure := false


func _init(settings: Settings) -> void:
	super("Settings", true)
	_settings = settings
	_add_way_out()
	var card := PanelContainer.new()
	var paper := Style.sheet(Style.WHITE, 26, 22)
	card.add_theme_stylebox_override("panel", paper)
	body.add_child(card)
	_list.add_theme_constant_override("separation", 0)
	card.add_child(_list)
	_switch("Coin sounds", "", "coin_sounds")
	_switch("Arcade noise", "The hum, the sea, somebody else winning", "arcade_noise")
	_switch("Vibration", "", "vibration")
	_switch("Shake on a big fall", "", "shake")
	_switch("Calm lights", "No flashing bulbs", "calm_lights")
	_switch("Hold to keep dropping", "One long press, not lots of taps", "hold_to_drop", false)
	var links := HBoxContainer.new()
	links.alignment = BoxContainer.ALIGNMENT_CENTER
	links.add_theme_constant_override("separation", 26)
	for one: Array in [["Is this gambling?", "gambling"], ["Privacy", "privacy"], ["Who made it", "credits"]]:
		var link := Style.link(one[0])
		link.add_theme_font_size_override("font_size", 20)
		link.pressed.connect(func() -> void: words_asked.emit(one[1]))
		links.add_child(link)
	body.add_child(links)
	var tools := PanelContainer.new()
	tools.add_theme_stylebox_override("panel", Style.sheet(Style.PAPER, 26, 22))
	body.add_child(tools)
	_list = VBoxContainer.new()
	_list.add_theme_constant_override("separation", 0)
	tools.add_child(_list)
	_list.add_child(Style.label("For the playtest", Style.heavy, 19, Style.QUIET))
	_switch("Show the frame rate", "", "show_frames")
	_switch("Earn 20 times faster", "To see the end sooner", "earn_faster")
	_choices("Go straight to machine", ["1", "2", "3", "4", "5", "6"], func(i: int) -> void: machine_asked.emit(i))
	_choices("Make something happen", ["Party", "Gull", "Dare", "The end"], func(i: int) -> void: nudge_asked.emit(["party", "gull", "dare", "last"][i]))
	_choices("Or have", ["Every prize", "A photo"], func(i: int) -> void: nudge_asked.emit(["prizes", "photo"][i]))
	var again := Style.link("Start again from Penny Falls")
	again.pressed.connect(func() -> void:
		if _sure:
			_sure = false
			again.text = "Start again from Penny Falls"
			start_again_asked.emit()
		else:
			_sure = true
			again.text = "Tap again to lose everything, prizes too"
	)
	closed.connect(func() -> void:
		_sure = false
		again.text = "Start again from Penny Falls"
	)
	body.add_child(again)
	again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER


## A line of small buttons, for the playtest tools.
func _choices(title: String, names: Array[String], chosen: Callable) -> void:
	_list.add_child(Style.gap(10))
	_list.add_child(Style.label(title, Style.strong, 23))
	_list.add_child(Style.gap(6))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	_list.add_child(row)
	for i in names.size():
		var made := Style.button(names[i], Style.WHITE, Style.INK, 20, Style.heavy)
		made.custom_minimum_size.y = 58
		made.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		made.pressed.connect(func() -> void: chosen.call(i))
		row.add_child(made)


func _switch(title: String, note: String, name_of: String, line := true) -> void:
	var row := Button.new()
	row.custom_minimum_size.y = 80 if note else 68
	row.toggle_mode = true
	row.focus_mode = Control.FOCUS_NONE
	row.accessibility_name = title
	row.button_pressed = _settings.get(name_of)
	for state: String in ["normal", "hover", "pressed", "hover_pressed"]:
		row.add_theme_stylebox_override(state, StyleBoxEmpty.new())
	var inside := HBoxContainer.new()
	inside.set_anchors_preset(Control.PRESET_FULL_RECT)
	inside.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(inside)
	var words := VBoxContainer.new()
	words.alignment = BoxContainer.ALIGNMENT_CENTER
	words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	words.add_theme_constant_override("separation", -1)
	words.mouse_filter = Control.MOUSE_FILTER_IGNORE
	words.add_child(Style.label(title, Style.strong, 25))
	if note:
		words.add_child(Style.label(note, Style.plain, 19, Style.QUIET))
	inside.add_child(words)
	var knob := Knob.new()
	knob.on = row.button_pressed
	inside.add_child(knob)
	row.toggled.connect(func(on: bool) -> void:
		knob.on = on
		_settings.set(name_of, on)
		changed.emit()
	)
	_settings.told.connect(func() -> void:
		row.set_pressed_no_signal(_settings.get(name_of))
		knob.on = row.button_pressed
	)
	_list.add_child(row)
	if line:
		var rule := ColorRect.new()
		rule.color = Style.LINE
		rule.custom_minimum_size.y = 2
		_list.add_child(rule)


class Knob:
	extends Control
	var on := false
	var _at := -1.0

	func _init() -> void:
		custom_minimum_size = Vector2(80, 46)
		size_flags_vertical = Control.SIZE_SHRINK_CENTER
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _process(delta: float) -> void:
		var wanted := 1.0 if on else 0.0
		if _at != wanted:
			_at = wanted if _at < 0.0 else move_toward(_at, wanted, delta * 7.0)
			queue_redraw()

	func _draw() -> void:
		var track := Style.sheet(Style.OFF.lerp(Style.accent, _at), 23, 0)
		draw_style_box(track, Rect2(Vector2.ZERO, size))
		draw_circle(Vector2(lerpf(23, size.x - 23, _at), 23), 18, Color.WHITE, true, -1, true)
