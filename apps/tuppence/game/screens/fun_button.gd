class_name FunButton
extends Control
## A round button in a corner of the machine: the party piece, or a fist to bang the glass with. The ring
## round it fills up, and when it matters it bounces.

signal pressed

const ACROSS := 78.0

var picture: Texture2D
var says := "":
	set(value):
		says = value
		accessibility_name = value
## How far round the ring has got, from 0 to 1.
var full := 0.0
## Bright and bouncing, or dim.
var is_ready := false
var bounces := true
var ring := Style.GOLD
## What's written on a little label under it, if anything.
var tag := ""

var _clock := 0.0
var _press := 0.0
var _grown := 0.0


func _init(new_picture: Texture2D) -> void:
	picture = new_picture
	custom_minimum_size = Vector2(ACROSS, ACROSS)
	size = custom_minimum_size
	pivot_offset = size / 2.0
	focus_mode = Control.FOCUS_NONE


func _gui_input(event: InputEvent) -> void:
	# Touches, not clicks, so it works while another finger is busy dropping coins.
	if event is InputEventScreenTouch and event.pressed:
		_press = 1.0
		pressed.emit()
		accept_event()


func _process(delta: float) -> void:
	_clock += delta
	_press = move_toward(_press, 0.0, delta * 6.0)
	_grown = move_toward(_grown, 1.0 if visible else 0.0, delta * 3.0)
	var bounce := absf(sin(_clock * 4.2)) * 0.07 if is_ready and bounces else 0.0
	var pop := 1.0 + sin(minf(_grown, 1.0) * PI) * 0.25
	scale = Vector2.ONE * (_grown * pop + bounce - _press * 0.12)
	queue_redraw()


func _draw() -> void:
	var middle := size / 2.0
	var out := ACROSS / 2.0
	draw_circle(middle + Vector2(0, 3), out, Color(0, 0, 0, 0.28), true, -1, true)
	draw_circle(middle, out, Style.PAPER, true, -1, true)
	draw_circle(middle, out - 3.0, Style.accent_dark, true, -1, true)
	if full > 0.0:
		draw_arc(middle, out - 6.5, -PI / 2.0, -PI / 2.0 + TAU * minf(full, 1.0), 48, ring, 6.0, true)
	draw_circle(middle, out - 11.0, Style.accent if is_ready else Style.accent.darkened(0.12), true, -1, true)
	var half := 18.0
	draw_texture_rect(picture, Rect2(middle - Vector2(half, half), Vector2(half, half) * 2.0), false, Color(1, 1, 1, 1.0 if is_ready else 0.62))
	if tag:
		var wide := Style.heavy.get_string_size(tag, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x
		var box := Rect2(middle.x - wide / 2.0 - 9.0, size.y - 13.0, wide + 18.0, 24)
		draw_style_box(Style.sheet(Style.GOLD, 12, 0), box)
		draw_string(Style.heavy, box.position + Vector2(9, 18), tag, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, Style.INK)
