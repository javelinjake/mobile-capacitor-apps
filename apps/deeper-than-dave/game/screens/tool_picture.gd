class_name ToolPicture
## Pictures of what's for sale. The spade changes, the bucket and the lamp too, so it looks like what you'll get.


static func of(what: String, look: int, wide := 72.0) -> TextureRect:
	var made := TextureRect.new()
	var cut := AtlasTexture.new()
	cut.atlas = preload("res://art/tool_pictures.webp")
	var row := ["spade", "bucket", "lamp", "winch"].find(what)
	cut.region = Rect2(clampi(look, 0, 3) * 200, row * 200, 200, 200)
	made.texture = cut
	made.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	made.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	made.custom_minimum_size = Vector2(wide, wide)
	made.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made
