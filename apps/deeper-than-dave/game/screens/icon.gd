class_name Icon
extends Control
## The few drawings on the round buttons, all with the same thick line.

var what := "eye"
var colour := Style.WHITE


func _draw() -> void:
	var c := size * 0.5
	var s := size.x / 52.0
	var wide := 3.4 * s
	match what:
		"long":
			for way: float in [-1.0, 1.0]:
				_line([c + Vector2(-6.5, way * 6.5) * s, c + Vector2(0, way * 13.0) * s, c + Vector2(6.5, way * 6.5) * s], wide)
			_line([c + Vector2(0, -11) * s, c + Vector2(0, 11) * s], wide)
		"eye":
			var lid := PackedVector2Array()
			for n in 25:
				var a := TAU * n / 24.0
				lid.append(c + Vector2(cos(a) * 14.0, sin(a) * 8.6 * (1.0 - 0.25 * absf(cos(a)))) * s)
			draw_polyline(lid, colour, wide, true)
			draw_circle(c, 4.6 * s, colour, true, -1, true)
		"back":
			_line([c + Vector2(4.5, -9.5) * s, c + Vector2(-5, 0) * s, c + Vector2(4.5, 9.5) * s], wide * 1.15)
		"cross":
			_line([c + Vector2(-7.5, -7.5) * s, c + Vector2(7.5, 7.5) * s], wide)
			_line([c + Vector2(7.5, -7.5) * s, c + Vector2(-7.5, 7.5) * s], wide)
		"cog":
			for n in 8:
				var way := Vector2.from_angle(TAU * n / 8.0)
				_line([c + way * 8.0 * s, c + way * 12.5 * s], wide * 1.35)
			draw_arc(c, 7.6 * s, 0, TAU, 32, colour, wide * 1.25, true)
		"camera":
			var body := Style.sheet(Color.TRANSPARENT, roundi(5 * s))
			body.set_border_width_all(roundi(wide))
			body.border_color = colour
			body.anti_aliasing = true
			draw_style_box(body, Rect2(c + Vector2(-14, -8.5) * s, Vector2(28, 20) * s))
			_line([c + Vector2(-5, -11.5) * s, c + Vector2(5, -11.5) * s], wide * 1.1)
			draw_arc(c + Vector2(0, 1.5) * s, 4.8 * s, 0, TAU, 24, colour, wide, true)
		"skip":
			for x: float in [-7.0, 3.0]:
				_line([c + Vector2(x, -7.5) * s, c + Vector2(x + 7.0, 0) * s, c + Vector2(x, 7.5) * s], wide)


func _line(spots: Array, wide: float) -> void:
	var line := PackedVector2Array(spots)
	draw_polyline(line, colour, wide, true)
	for spot in line:
		draw_circle(spot, wide * 0.5, colour, true, -1, true)
