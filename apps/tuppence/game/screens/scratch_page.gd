class_name ScratchPage
extends Control
## A brand new 2p, and a chance to scratch your initials on it. It comes up once, before the first coin.

signal done(lines: Array[PackedVector2Array])

const PICTURE := preload("res://art/lucky_2p.png")
## How far across the picture the coin goes.
const REACH := 0.955

var _sheet := Style.label("THIS ONE’S YOURS", Style.bungee, 38, Style.WHITE)
var _words := Style.label("Scratch your initials on it. It goes in first, it’s lucky, and it always comes back.", Style.strong, 24, Style.WHITE, true)
var _coin := Face.new()
var _mine := Style.button("THAT’S MINE")
var _others := HBoxContainer.new()
var _rub := _link("Rub it out")
var _dad := _link("Let Dad do it")
var _up := 0.0
var _leaving := false


func _init() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var shade := ColorRect.new()
	shade.color = Color(0.11, 0.03, 0.08, 0.88)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(shade)
	_sheet.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	for part: Control in [_sheet, _words, _coin, _mine, _others]:
		add_child(part)
	_others.alignment = BoxContainer.ALIGNMENT_CENTER
	_others.add_theme_constant_override("separation", 48)
	_others.add_child(_rub)
	_others.add_child(_dad)
	_rub.pressed.connect(_coin.wipe)
	_dad.pressed.connect(func() -> void:
		var his := Lucky.new()
		his.mark_with_a_cross()
		_finish(his.scratches)
	)
	_mine.pressed.connect(func() -> void: _finish(_coin.lines))


static func _link(text: String) -> LinkButton:
	var made := Style.link(text)
	for state: String in ["font_color", "font_pressed_color", "font_hover_color", "font_hover_pressed_color"]:
		made.add_theme_color_override(state, Style.WHITE)
	return made


func ask() -> void:
	visible = true
	_leaving = false
	_up = 0.0
	_coin.wipe()


func is_up() -> bool:
	return visible and not _leaving


func _finish(lines: Array[PackedVector2Array]) -> void:
	if _leaving:
		return
	_leaving = true
	_coin.lines = lines
	_coin.queue_redraw()
	done.emit(lines.duplicate())


func _process(delta: float) -> void:
	if not visible:
		return
	_up = move_toward(_up, 0.0 if _leaving else 1.0, delta * 3.0)
	if _leaving and _up <= 0.0:
		visible = false
	modulate.a = _up
	var big := minf(size.x - 60.0, size.y * 0.44)
	var top := size.y * 0.5 - big / 2.0 - 10.0
	_coin.size = Vector2(big, big)
	_coin.position = Vector2((size.x - big) / 2.0, top + 60.0 * pow(1.0 - _up, 3.0))
	_sheet.size = Vector2(size.x, 50)
	_sheet.position = Vector2(0, top - 176.0)
	_words.size = Vector2(minf(size.x - 60.0, 460.0), 0)
	_words.position = Vector2((size.x - _words.size.x) / 2.0, top - 118.0)
	_mine.modulate.a = 1.0 if _coin.lines else 0.4
	_mine.disabled = _coin.lines.is_empty()
	_rub.modulate.a = 1.0 if _coin.lines else 0.4
	_mine.size = Vector2(minf(size.x - 80.0, 420.0), 84)
	_mine.position = Vector2((size.x - _mine.size.x) / 2.0, top + big + 26.0)
	_others.size = Vector2(size.x, 62)
	_others.position = Vector2(0, top + big + 122.0)


## The coin's face, and whatever's been scratched on it.
class Face:
	extends Control
	var lines: Array[PackedVector2Array] = []
	var _going := PackedVector2Array()
	var _finger := -1

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP

	func wipe() -> void:
		lines = []
		_going.clear()
		queue_redraw()

	func _gui_input(event: InputEvent) -> void:
		if event is InputEventScreenTouch:
			if event.pressed and _finger < 0:
				_finger = event.index
				_going = PackedVector2Array([_on_coin(event.position)])
			elif not event.pressed and event.index == _finger:
				_finger = -1
				_keep()
		elif event is InputEventScreenDrag and event.index == _finger and lines.size() < Lucky.MOST_LINES:
			var at := _on_coin(event.position)
			if _going and at.distance_to(_going[-1]) > 0.018:
				_going.append(at)
				if _going.size() >= Lucky.MOST_POINTS:
					_keep()
					_going = PackedVector2Array([at])
				queue_redraw()

	func _keep() -> void:
		if _going.size() > 1:
			lines.append(_going.duplicate())
		_going.clear()
		queue_redraw()

	## From -1 to 1 across the coin, and never off the edge of it.
	func _on_coin(at: Vector2) -> Vector2:
		return ((at / size * 2.0 - Vector2.ONE) / REACH).limit_length(0.93)

	func _draw() -> void:
		draw_texture_rect(PICTURE, Rect2(Vector2.ZERO, size), false)
		for line: PackedVector2Array in lines + ([_going] if _going.size() > 1 else []):
			var points := PackedVector2Array()
			for at in line:
				points.append((at * REACH * 0.5 + Vector2(0.5, 0.5)) * size)
			for layer: Array in [[Vector2(1.5, 2.5), 11.0, Color(0.24, 0.08, 0.03, 0.55)], [Vector2.ZERO, 8.0, Color("#6E2C12")], [Vector2(-0.6, -1.0), 4.6, Color("#FFC79B")]]:
				var moved := Transform2D(0.0, layer[0]) * points
				draw_polyline(moved, layer[2], layer[1], true)
				for end: Vector2 in [moved[0], moved[-1]]:
					draw_circle(end, layer[1] / 2.0, layer[2], true, -1, true)
