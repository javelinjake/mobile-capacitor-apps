class_name Title
extends Control
## The first screen: the pier at sunset and one big button.

signal play_asked

const PICTURE := preload("res://art/title.png")

var _picture := TextureRect.new()
var _logo := Logo.new()
var _panel := PanelContainer.new()
var _play := Style.button("", Style.RASPBERRY, Style.WHITE, 30)
var _line := Style.label("", Style.strong, 21, Style.QUIET, true)
var _leaving := -1.0
var _clock := 0.0


func _init(settings: Settings) -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	clip_contents = true
	_picture.texture = PICTURE
	_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_picture)
	_logo.settings = settings
	add_child(_logo)
	var paper := Style.sheet(Style.PAPER, 34, 26, true)
	paper.corner_radius_bottom_left = 0
	paper.corner_radius_bottom_right = 0
	paper.expand_margin_bottom = 80
	_panel.add_theme_stylebox_override("panel", paper)
	add_child(_panel)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 12)
	_panel.add_child(stack)
	stack.add_child(Style.gap(2))
	_line.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stack.add_child(_line)
	_play.custom_minimum_size.y = 92
	_play.pressed.connect(func() -> void:
		if _leaving < 0.0:
			_leaving = 0.0
			play_asked.emit()
	)
	stack.add_child(_play)
	var note := Style.label("Every drop is free. You can’t lose money.", Style.plain, 20, Style.QUIET)
	note.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stack.add_child(note)


func show_play(play: Play) -> void:
	_play.text = "PENNY FALLS"
	_line.text = "Save the pier, 2p at a time"
	if play.owned:
		_line.text = "%s in your pocket, %d of %d upgrades bought" % [Money.say(play.money), play.owned.size(), Upgrades.ALL.size()]
	_leaving = -1.0
	visible = true


func _process(delta: float) -> void:
	if not visible:
		return
	_clock += delta
	if _leaving >= 0.0:
		_leaving += delta * 1.7
		if _leaving >= 1.0:
			visible = false
	var gone := pow(clampf(_leaving, 0.0, 1.0), 2.0)
	var inset := Style.insets(get_viewport())
	var wide := minf(size.x, Style.WIDE + 40.0)
	var high := _panel.get_combined_minimum_size().y + inset.y
	_panel.size = Vector2(wide, high)
	_panel.position = Vector2((size.x - wide) / 2.0, size.y - high + (high + 40.0) * gone)
	# A slow drift, so the picture isn't quite still.
	var drift := sin(_clock * 0.25) * 9.0
	_picture.position = Vector2(-12.0 + drift, -size.y * gone - 6.0)
	_picture.size = size + Vector2(24, 12)
	_logo.position = Vector2(size.x / 2.0, inset.x + 128.0 - size.y * gone * 1.1)


## TUPPENCE in lights.
class Logo:
	extends Node2D
	var settings: Settings
	var _clock := 0.0

	func _process(delta: float) -> void:
		_clock += delta
		queue_redraw()

	func _draw() -> void:
		var word := "TUPPENCE"
		var big := 92
		var wide := Style.inline.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, big).x
		var from := Vector2(-wide / 2.0, 33)
		draw_string_outline(Style.bungee, from + Vector2(0, 7), word, HORIZONTAL_ALIGNMENT_LEFT, -1, big, 14, Color("#5A0E36"))
		draw_string_outline(Style.bungee, from, word, HORIZONTAL_ALIGNMENT_LEFT, -1, big, 10, Style.RASPBERRY)
		draw_string(Style.bungee, from, word, HORIZONTAL_ALIGNMENT_LEFT, -1, big, Style.RASPBERRY)
		draw_string(Style.inline, from, word, HORIZONTAL_ALIGNMENT_LEFT, -1, big, Style.PAPER)
		for i in 26:
			var top := i < 13
			var at := Vector2(lerpf(-wide / 2.0, wide / 2.0, (i % 13) / 12.0), -70.0 if top else 68.0)
			var lit := 0.9 if settings.calm_lights else 0.45 + 0.55 * maxf(0.0, cos((i % 13 + (0 if top else 1) - _clock * 2.6) * PI))
			draw_circle(at, 15, Color(1.0, 0.72, 0.3, 0.16 * lit), true, -1, true)
			draw_circle(at, 6.5, Color("#7A3A20").lerp(Color("#FFF0B4"), lit), true, -1, true)
