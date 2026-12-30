class_name LuckyCoin
## Your lucky 2p, wherever it's drawn: an ordinary Penny Falls tuppence, whatever machine it's in, with your
## initials scratched on the front.

const SIZE := 256
const THICK := 5.0


## What's scratched on it, as a picture: white is as deep as it goes.
static func picture(scratches: Array[PackedVector2Array], size := SIZE) -> ImageTexture:
	var sheet := Image.create_empty(size, size, false, Image.FORMAT_R8)
	for line in scratches:
		for i in line.size() - 1:
			_scratch(sheet, _place(line[i], size), _place(line[i + 1], size), THICK * size / SIZE)
	sheet.generate_mipmaps()
	return ImageTexture.create_from_image(sheet)


static func _place(at: Vector2, size: int) -> Vector2:
	return (at * 0.5 + Vector2(0.5, 0.5)) * size


static func _scratch(sheet: Image, from: Vector2, to: Vector2, thick: float) -> void:
	var half := thick / 2.0
	var box := Rect2i(Rect2(from, Vector2.ZERO).expand(to).grow(half + 1.0)).intersection(Rect2i(Vector2i.ZERO, sheet.get_size()))
	for y in range(box.position.y, box.end.y):
		for x in range(box.position.x, box.end.x):
			var spot := Vector2(x + 0.5, y + 0.5)
			var away := spot.distance_to(Geometry2D.get_closest_point_to_segment(spot, from, to))
			var deep := clampf(half + 0.7 - away, 0.0, 1.0)
			if deep > sheet.get_pixel(x, y).r:
				sheet.set_pixel(x, y, Color(deep, 0, 0))


static func paint(scratches: Array[PackedVector2Array]) -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = preload("res://look/lucky.gdshader")
	made.set_shader_parameter("faces", Looks.art(0, "coins.png"))
	made.set_shader_parameter("columns", 3.0)
	made.set_shader_parameter("scratches", picture(scratches))
	return made


## A small flat picture of it, for the front of the hopper.
static func small(lucky: Lucky) -> Texture2D:
	const ACROSS := 96
	var face := (preload("res://art/lucky_2p.png") as Texture2D).get_image()
	if face.is_compressed():
		face.decompress()
	face.convert(Image.FORMAT_RGBA8)
	face.clear_mipmaps()
	face.resize(ACROSS, ACROSS, Image.INTERPOLATE_LANCZOS)
	var cuts := picture(lucky.scratches, ACROSS).get_image()
	cuts.clear_mipmaps()
	for y in ACROSS:
		for x in ACROSS:
			var deep := minf(cuts.get_pixel(x, y).r * 1.4, 1.0)
			if deep > 0.0:
				var was := face.get_pixel(x, y)
				face.set_pixel(x, y, was.lerp(Color(1.0, 0.86, 0.72, was.a), deep))
	return ImageTexture.create_from_image(face)
