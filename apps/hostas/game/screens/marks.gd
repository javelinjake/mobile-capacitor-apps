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


## A rosette, or a card if it's only a card. `middle` goes round the button, and `edge` round the ruffle.
static func rosette(rank: int) -> ImageTexture:
	var edge: String = ["", "", "#c98f3a", "#3f74b5", "#d23b33"][rank]
	var deep: String = ["", "", "#94611c", "#285288", "#9c231f"][rank]
	var ruffle := ""
	for i in 18:
		var a := i * TAU / 18.0
		ruffle += '<circle cx="%.1f" cy="%.1f" r="9.5" fill="%s"/>' % [60 + cos(a) * 39, 54 + sin(a) * 39, edge if i % 2 else deep]
	return _draw("rosette_%d" % rank, '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="150"><path d="M42 80 L30 146 L47 134 L58 148 L62 84 Z" fill="%s"/><path d="M78 80 L90 146 L73 134 L62 148 L58 84 Z" fill="%s"/>%s<circle cx="60" cy="54" r="38" fill="%s"/><circle cx="60" cy="54" r="31" fill="#fff6e2"/><circle cx="60" cy="54" r="27" fill="none" stroke="%s" stroke-width="1.6"/></svg>' % [deep, edge, ruffle, edge, edge])
