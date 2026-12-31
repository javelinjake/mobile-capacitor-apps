class_name ToolPicture
## Pictures of what's for sale. Every tool has its own, and the rest change as they get better, so it looks like
## what you'll get.


static func of(what: String, look: int, wide := 72.0) -> TextureRect:
	var made := TextureRect.new()
	var cut := AtlasTexture.new()
	cut.atlas = preload("res://art/tool_pictures.webp")
	# Twelve tools in the first three rows, and four of each of the others under them.
	var place := clampi(look, 0, 11) if what == "tool" else ["bucket", "lamp", "winch"].find(what) * 4 + 12 + clampi(look, 0, 3)
	cut.region = Rect2(place % 4 * 200, place / 4 * 200, 200, 200)
	made.texture = cut
	made.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	made.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	made.custom_minimum_size = Vector2(wide, wide)
	made.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made
