class_name ReadyRow
extends Control
## "Ready to drop", and coins that light up as the hopper fills. It sits on the machine's own front edge.

const EACH := 25.0

## This machine's coin, and what to say instead of "Ready to drop".
var coin: Texture2D
var sulking := false
## How many it holds, and your lucky 2p when it's next to go.
var holds := 12
var lucky: Texture2D
var lucky_next := false

var _ready_now := 12.0
var _nudge := 0.0
var _shining := 0.0


func _init() -> void:
	custom_minimum_size = Vector2(Style.WIDE, 40)
	size = custom_minimum_size
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func show_ready(ready_now: float, delta: float) -> void:
	_ready_now = ready_now
	_nudge = move_toward(_nudge, 0.0, delta * 4.0)
	_shining = move_toward(_shining, 0.0, delta * 1.4)
	queue_redraw()


## The lucky 2p's back.
func shine() -> void:
	_shining = 1.0


## None were ready: the row shakes its head.
func refuse() -> void:
	_nudge = 1.0


func _draw() -> void:
	var words := "It’s sulking" if sulking else "Ready to drop"
	var wide := Style.strong.get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, 22).x
	# A bigger hopper has the same room on the machine, so they bunch up.
	var many := holds
	var each := minf(EACH, 300.0 / many)
	var left := (size.x - wide - 14.0 - many * each) / 2.0 + sin(_nudge * 20.0) * _nudge * 9.0
	var middle := size.y / 2.0
	draw_string(Style.strong, Vector2(left, middle + 8.0), words, HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Style.PAPER)
	for i in many:
		var at := Vector2(left + wide + 14.0 + (i + 0.5) * each, middle)
		draw_circle(at, 9.5, Color(Style.accent_dark.darkened(0.55), 0.75))
		var full := clampf(_ready_now - i, 0.0, 1.0)
		if full >= 1.0:
			draw_texture_rect(coin, Rect2(at - Vector2(11.5, 11.5), Vector2(23, 23)), false, Color(1, 1, 1, 0.35 if sulking else 1.0))
			if lucky_next and lucky and full >= 1.0 and i == mini(int(_ready_now), many) - 1:
				draw_circle(at, 15.5 + 14.0 * _shining, Color(Style.GOLD, 1.0 - _shining * 0.6), true, -1, true)
				draw_texture_rect(lucky, Rect2(at - Vector2(14, 14), Vector2(28, 28)), false)
		elif full > 0.0:
			draw_arc(at, 6.0, -PI / 2.0, -PI / 2.0 + TAU * full, 18, Style.accent_pale, 3.5, true)
