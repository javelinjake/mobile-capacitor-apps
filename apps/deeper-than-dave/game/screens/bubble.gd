class_name Bubble
extends Control
## Something somebody's saying, with a tail pointing at them.

const PAD := Vector2(14, 11)
var _words := Style.words("", 17, Style.DARK, 700)
var _tail := Vector2(40, 0)
var _left := 0.0
var _in := 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_words)
	visible = false


func say(what: String, wide := 168.0, long := 6.0) -> void:
	_words.text = what
	_words.custom_minimum_size.x = wide - PAD.x * 2.0
	_words.size = Vector2(wide - PAD.x * 2.0, 0)
	_words.position = PAD
	_left = long
	_in = 0.0
	visible = what != ""
	await get_tree().process_frame
	size = Vector2(wide, _words.get_minimum_size().y + PAD.y * 2.0)
	queue_redraw()


func hush() -> void:
	_left = minf(_left, 0.0)


## Keep it on the screen, with the tail on whoever's talking.
func point_at(spot: Vector2) -> void:
	var across := get_parent_area_size().x
	position = Vector2(clampf(spot.x - size.x * 0.72, 12.0, across - size.x - 12.0), maxf(spot.y - size.y - 16.0, 96.0))
	var tail := Vector2(clampf(spot.x - position.x, 26.0, size.x - 26.0), size.y)
	if tail.distance_to(_tail) > 0.5:
		_tail = tail
		queue_redraw()


func _process(delta: float) -> void:
	if not visible:
		return
	_left -= delta
	_in = clampf(_in + (delta if _left > 0.0 else -delta) / 0.18, 0.0, 1.0)
	pivot_offset = _tail + Vector2(0, 14)
	scale = Vector2.ONE * (0.6 + 0.4 * ease(_in, 0.4))
	modulate.a = _in
	if _in <= 0.0 and _left <= 0.0:
		visible = false


func _draw() -> void:
	var box := Style.sheet(Style.WHITE, 16)
	box.shadow_color = Color(0.12, 0.05, 0.02, 0.22)
	box.shadow_size = 5
	box.shadow_offset = Vector2(0, 3)
	draw_style_box(box, Rect2(Vector2.ZERO, size))
	draw_colored_polygon(PackedVector2Array([_tail + Vector2(-11, -1), _tail + Vector2(9, -1), _tail + Vector2(3, 14)]), Style.WHITE)
