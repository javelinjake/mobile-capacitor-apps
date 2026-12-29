class_name SettingsPage
extends Page
## Sound, lights and how dropping works. Everything saves as you change it. The last part is only for playtests.

signal changed
signal start_again_asked

var _settings: Settings
var _list := VBoxContainer.new()
var _sure := false


func _init(settings: Settings) -> void:
	super("Settings")
	_settings = settings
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
	var tools := PanelContainer.new()
	tools.add_theme_stylebox_override("panel", Style.sheet(Style.PAPER, 26, 22))
	body.add_child(tools)
	_list = VBoxContainer.new()
	_list.add_theme_constant_override("separation", 0)
	tools.add_child(_list)
	_list.add_child(Style.label("For the playtest", Style.heavy, 19, Style.QUIET))
	_switch("Show the frame rate", "", "show_frames")
	_switch("Earn five times faster", "To see the end sooner", "earn_faster", false)
	var again := Style.link("Start again from one tuppence")
	again.pressed.connect(func() -> void:
		if _sure:
			_sure = false
			again.text = "Start again from one tuppence"
			start_again_asked.emit()
		else:
			_sure = true
			again.text = "Tap again to lose everything"
	)
	closed.connect(func() -> void:
		_sure = false
		again.text = "Start again from one tuppence"
	)
	body.add_child(again)
	again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER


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
		var track := Style.sheet(Style.OFF.lerp(Style.RASPBERRY, _at), 23, 0)
		draw_style_box(track, Rect2(Vector2.ZERO, size))
		draw_circle(Vector2(lerpf(23, size.x - 23, _at), 23), 18, Color.WHITE, true, -1, true)
