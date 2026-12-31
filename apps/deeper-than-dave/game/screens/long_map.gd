class_name LongMap
extends Control
## The whole hole in one picture, down to the bottom, with Dave's next to it.

const ROWS := 640
const CELLS := 56
const REACH := 5.6
const WIDE := 24.0
const TOP := 96.0

var game: Game
var ground: Ground
var tall := 0.0
var done := false

var _earth := ColorRect.new()
var _stuff := ShaderMaterial.new()
var _dug := Image.create(CELLS, ROWS, false, Image.FORMAT_L8)
var _row := 0
var _marks: Control = Control.new()


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	tall = maxf(maxf(game.deepest, game.dave.deep) * 1.12 + 1.5, 12.0)
	_earth.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stuff.shader = preload("res://look/long.gdshader")
	_earth.material = _stuff
	add_child(_earth)
	_marks.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_marks.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_marks.draw.connect(_draw_marks)
	add_child(_marks)
	_stuff.set_shader_parameter("strata", _strata())
	_stuff.set_shader_parameter("earth", preload("res://art/earth.webp"))
	_stuff.set_shader_parameter("dug", ImageTexture.create_from_image(_dug))
	_stuff.set_shader_parameter("deep", tall)
	_stuff.set_shader_parameter("wide", WIDE)
	_stuff.set_shader_parameter("daves", game.dave.deep)
	_stuff.set_shader_parameter("drawn", 0.0)
	resized.connect(_fit)
	_fit()


func _fit() -> void:
	_earth.position = Vector2(0, TOP)
	_earth.size = Vector2(size.x, maxf(size.y - TOP, 1.0))
	_stuff.set_shader_parameter("size", _earth.size)
	_marks.queue_redraw()


func _strata() -> ImageTexture:
	# The tint in the colour, halved to fit, and which picture of the ground to use in the alpha.
	var made := Image.create(1, 1024, false, Image.FORMAT_RGBA8)
	for n in 1024:
		var band: Array = Layers.band_at(0.0, (n + 0.5) / 1024.0 * tall)
		var tint: Vector3 = band[2] * 0.5
		made.set_pixel(0, n, Color(tint.x, tint.y, tint.z, int(band[1]) / 255.0))
	return ImageTexture.create_from_image(made)


## Look down the hole a bit at a time, so it draws itself from the top.
func work(most := 5000) -> void:
	if done:
		return
	var until := Time.get_ticks_usec() + most
	while _row < ROWS and Time.get_ticks_usec() < until:
		var y := -(_row + 0.5) / ROWS * tall
		if y > -game.deepest - 4.0:
			for n in CELLS:
				var x := ((n + 0.5) / CELLS * 2.0 - 1.0) * REACH
				var in_ := ground.at(Vector3(x, y, Feel.LINE)) if y < -0.35 or absf(x) < 0.85 else 1.0
				_dug.set_pixel(n, _row, Color.from_hsv(0, 0, clampf(0.5 - in_ * 1.6, 0.0, 1.0)))
		_row += 1
	_stuff.set_shader_parameter("dug", ImageTexture.create_from_image(_dug))
	_stuff.set_shader_parameter("drawn", float(_row) / ROWS)
	done = _row >= ROWS
	_marks.queue_redraw()


func at(x: float, deep: float) -> Vector2:
	return Vector2((0.36 + x / WIDE) * size.x, TOP + deep / tall * _earth.size.y)


func _draw_marks() -> void:
	var font := Style.plain(700)
	var step := 1.0
	for each: float in [1.0, 2.0, 5.0, 10.0, 20.0, 50.0, 100.0, 200.0, 500.0, 1000.0, 2000.0]:
		step = each
		if tall / each <= 11.0:
			break
	var deep := step
	while deep < tall:
		var y := at(0, deep).y
		_marks.draw_rect(Rect2(0, y - 1, 12, 2), Color(1, 1, 1, 0.9))
		_words(font, "%d m" % roundi(deep) if deep == step else str(roundi(deep)), Vector2(17, y + 5), 14, Style.WHITE)
		deep += step
	_sky()
	for key: String in game.rooms:
		_room(key)
	var reached := float(_row) / ROWS * tall
	if reached >= minf(game.deepest, tall * 0.99):
		_who("You", at(ground_x(), game.deepest), Color("#e23b32"), Color("#f7b718"))
	_who("Dave", at((0.76 - 0.36) * WIDE, game.dave.deep), Color("#2f9560"), Color("#7a4bb5"))


func ground_x() -> float:
	var best := 0.0
	var most := 0.0
	for n in CELLS:
		var row := clampi(roundi((game.deepest - 0.4) / tall * ROWS), 0, ROWS - 1)
		var in_ := _dug.get_pixel(n, row).r
		if in_ > most:
			most = in_
			best = ((n + 0.5) / CELLS * 2.0 - 1.0) * REACH
	return best


func _sky() -> void:
	var picture: Texture2D = preload("res://art/garden_cut.webp")
	var big := picture.get_size()
	_marks.draw_texture_rect_region(picture, Rect2(0, 0, size.x, TOP), Rect2(big.x * 0.14, big.y * (0.937 - 0.72 * TOP / size.x * big.x / big.y), big.x * 0.72, big.x * 0.72 * TOP / size.x))
	_marks.draw_rect(Rect2(0, TOP - 3, size.x, 4), Color("#6fb834"))


func _room(key: String) -> void:
	for place in Rooms.between(float(key.lstrip("abcdefghijklmnopqrstuvwxyz")) - 1.0, float(key.lstrip("abcdefghijklmnopqrstuvwxyz")) + 1.0):
		if place.key != key:
			continue
		var spot := at(place.middle.x, -place.middle.y)
		var tone: Color = {"shelter": Color("#8fa7a4"), "railway": Color("#c9382f"), "dave": Color("#7a4bb5"), "ship": Color("#b4763f"), "cave": Color("#8f86c9"), "lake": Color("#2f8fb8"), "cafe": Color("#e4572e")}.get(place.id, Color.WHITE)
		_marks.draw_circle(spot, 7.5, Style.DARK, true, -1, true)
		_marks.draw_circle(spot, 5.5, tone, true, -1, true)


func _who(name_: String, feet: Vector2, hat: Color, jumper: Color) -> void:
	_marks.draw_circle(feet + Vector2(0, -5), 7.0, Style.DARK, true, -1, true)
	_marks.draw_circle(feet + Vector2(0, -14), 7.5, Style.DARK, true, -1, true)
	_marks.draw_circle(feet + Vector2(0, -5), 5.2, jumper, true, -1, true)
	_marks.draw_circle(feet + Vector2(0, -13), 5.4, Color("#eab08f"), true, -1, true)
	_marks.draw_circle(feet + Vector2(0, -16.5), 5.0, hat, true, -1, true)
	_marks.draw_circle(feet + Vector2(0, -22), 2.4, Color("#fffaf0"), true, -1, true)
	_words(Style.loud, name_, feet + Vector2(16, -4), 17, Style.WHITE)


func _words(font: Font, words: String, where: Vector2, big: int, colour: Color) -> void:
	_marks.draw_string_outline(font, where, words, HORIZONTAL_ALIGNMENT_LEFT, -1, big, 6, Style.DARK)
	_marks.draw_string(font, where, words, HORIZONTAL_ALIGNMENT_LEFT, -1, big, colour)
