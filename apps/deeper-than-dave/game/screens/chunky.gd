class_name Chunky
extends Button
## A button you'd want to press: solid, with an edge along the bottom, and it goes down when you do. A line of big
## words and, if it needs it, a line of small ones.

var main: Label
var small: Label
var icon_: Icon
var _box := Style.column(-2)
var _colour := Style.YELLOW
var _deep := 5
var _sink := 0.0


static func make(words: String, under := "", colour := Style.YELLOW, high := 64.0, size := 22) -> Chunky:
	var made := Chunky.new()
	made._colour = colour
	made.custom_minimum_size = Vector2(0, high)
	made.focus_mode = Control.FOCUS_NONE
	var ink := Style.DARK if colour.get_luminance() > 0.4 else Style.WHITE
	made.main = Style.title(words, size, ink)
	made.small = Style.words(under, 15, Color(Style.DARK, 0.82) if ink == Style.DARK else Style.CREAM, 700, false)
	made.small.visible = under != ""
	for each: Label in [made.main, made.small]:
		each.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		each.clip_text = false
		made._box.add_child(each)
	made._dress()
	return made


## A round one with a drawing on it.
static func round(what: String, colour := Style.DARK, wide := 52.0) -> Chunky:
	var made := Chunky.new()
	made._colour = colour
	made._deep = 0
	made.custom_minimum_size = Vector2(wide, wide)
	made.size = Vector2(wide, wide)
	made.focus_mode = Control.FOCUS_NONE
	made.icon_ = Icon.new()
	made.icon_.what = what
	made.icon_.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	made.icon_.mouse_filter = Control.MOUSE_FILTER_IGNORE
	made.add_child(made.icon_)
	made._dress(wide * 0.5)
	return made


func _ready() -> void:
	if main:
		_box.alignment = BoxContainer.ALIGNMENT_CENTER
		_box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		add_child(_box)
	button_down.connect(func() -> void: _sink = 1.0)


func paint(colour: Color) -> void:
	if colour == _colour:
		return
	_colour = colour
	_dress(size.x * 0.5 if icon_ else 18.0)


func _dress(radius := 18.0) -> void:
	var light := _colour.get_luminance() > 0.4
	for state: String in ["normal", "hover", "disabled", "pressed", "hover_pressed"]:
		var box := Style.sheet(_colour, roundi(radius), 10, 4)
		if _deep > 0:
			box.border_width_bottom = _deep
			box.border_color = _colour.darkened(0.24) if light else _colour.darkened(0.45)
		if state.contains("pressed"):
			box.border_width_bottom = 0
			box.expand_margin_top = -_deep
			box.bg_color = _colour.darkened(0.06) if light else _colour.lightened(0.08)
		if state == "disabled":
			box.bg_color = Style.CARD_UP
			box.border_color = Style.CARD_UP.darkened(0.3)
		add_theme_stylebox_override(state, box)
	if icon_:
		icon_.colour = Style.DARK if light else Style.WHITE
		icon_.queue_redraw()


func _process(_delta: float) -> void:
	var down := is_pressed()
	if main:
		_box.offset_top = 2.0 if down else -_deep
		_box.offset_bottom = 2.0 if down else 0.0
		if disabled:
			main.add_theme_color_override("font_color", Style.QUIET)
			small.add_theme_color_override("font_color", Style.QUIET)


func say(words: String, under := "") -> void:
	if main.text != words:
		main.text = words
	if small.text != under:
		small.text = under
	small.visible = under != ""
