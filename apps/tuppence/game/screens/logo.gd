class_name Logo
extends Node2D
## TUPPENCE in lights.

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
