class_name Marks
## The few little signs that aren't words, drawn once.

static var _made: Dictionary[String, ImageTexture] = {}


static func _draw(name: String, inside: String, size := 24) -> ImageTexture:
	if name not in _made:
		var picture := Image.new()
		picture.load_svg_from_string('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 24 24">%s</svg>' % [size, size, inside], 3.0)
		picture.generate_mipmaps()
		var texture := ImageTexture.create_from_image(picture)
		texture.set_size_override(Vector2i(size, size))
		_made[name] = texture
	return _made[name]


static func _line(path: String, wide := 3.2) -> String:
	return '<path d="%s" fill="none" stroke="#fff" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"/>' % [path, wide]


static func back() -> ImageTexture:
	return _draw("back", _line("M15 4 L7 12 L15 20"))


static func left() -> ImageTexture:
	return _draw("left", _line("M15 4.5 L7.5 12 L15 19.5", 3.6), 34)


static func right() -> ImageTexture:
	return _draw("right", _line("M9 4.5 L16.5 12 L9 19.5", 3.6), 34)


static func pause() -> ImageTexture:
	return _draw("pause", _line("M8.5 5 V19 M15.5 5 V19", 3.4))


static func settings() -> ImageTexture:
	return _draw("settings", _line("M4 7 H20 M4 17 H20", 2.6) + '<circle cx="9" cy="7" r="3.6" fill="#fff"/><circle cx="15.5" cy="17" r="3.6" fill="#fff"/>')


static func shoe(size := 24) -> ImageTexture:
	return _draw("shoe%d" % size, '<path d="M3 6.5 C5 8 7.5 8 9.5 6.5 L14 11.5 C17 12.5 21 12.8 21.4 16 L3 16 Z" fill="#fff"/><rect x="2.4" y="17" width="19.4" height="2.8" rx="1.4" fill="#fff"/>', size)


static func lock() -> ImageTexture:
	return _draw("lock", '<rect x="4.5" y="10.5" width="15" height="10.5" rx="3" fill="#fff"/>' + _line("M8 10.5 V7.6 A4 4 0 0 1 16 7.6 V10.5", 2.6))


static func paw(size := 24) -> ImageTexture:
	return _draw("paw%d" % size, '<ellipse cx="4.4" cy="11" rx="2.5" ry="3.1" fill="#fff" transform="rotate(-24 4.4 11)"/><ellipse cx="9.2" cy="5.8" rx="2.5" ry="3.4" fill="#fff" transform="rotate(-7 9.2 5.8)"/><ellipse cx="14.8" cy="5.8" rx="2.5" ry="3.4" fill="#fff" transform="rotate(7 14.8 5.8)"/><ellipse cx="19.6" cy="11" rx="2.5" ry="3.1" fill="#fff" transform="rotate(24 19.6 11)"/><path d="M12 11.2 C15.4 11.2 18.6 15.4 18 18.6 C17.5 21.4 14.4 21 12 20.6 C9.6 21 6.5 21.4 6 18.6 C5.4 15.4 8.6 11.2 12 11.2 Z" fill="#fff"/>', size)


## Some of three, and the rest faint.
static func paws(parent: Node, many: int, size := 24, gap := 4) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", gap)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(row)
	for i in 3:
		var one := TextureRect.new()
		one.texture = paw(size)
		one.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
		one.custom_minimum_size = Vector2(size, size)
		one.pivot_offset = Vector2(size, size) * 0.5
		one.modulate = Ui.MOON if i < many else Ui.BUTTON
		one.mouse_filter = Control.MOUSE_FILTER_IGNORE
		row.add_child(one)
	return row
