class_name Pictures
## Small pictures of everything there is to find, all on one sheet.

const ACROSS := 10
const BIG := 176
static var _made := {}


static func of(id: String) -> AtlasTexture:
	if not _made.has(id):
		var place := Catalogue.place(id)
		var cut := AtlasTexture.new()
		cut.atlas = preload("res://art/find_pictures.webp")
		cut.region = Rect2(place % ACROSS * BIG, place / ACROSS * BIG, BIG, BIG)
		_made[id] = cut
	return _made[id]
