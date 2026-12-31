class_name Marks
## The few little signs that aren't words, drawn once.

static var _made: Dictionary[String, ImageTexture] = {}


static func _draw(name: String, svg: String) -> ImageTexture:
	if name not in _made:
		var picture := Image.new()
		picture.load_svg_from_string(svg, 3.0)
		picture.generate_mipmaps()
		var texture := ImageTexture.create_from_image(picture)
		texture.set_size_override(Vector2i(picture.get_width() / 3, picture.get_height() / 3))
		_made[name] = texture
	return _made[name]


static func back() -> ImageTexture:
	return _draw("back", '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M15 4 L7 12 L15 20" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>')


static func pause() -> ImageTexture:
	return _draw("pause", '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M8.5 5 V19 M15.5 5 V19" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>')
