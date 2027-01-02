class_name Shelf
## Puts things on the phone and gets them back. A new copy's written beside the old one before it replaces it,
## and the last good one's kept, so a phone that dies half way through a save loses nothing.

const STREET := "user://street.json"


static func keep(place: String, what: Dictionary) -> bool:
	var file := FileAccess.open(place + ".new", FileAccess.WRITE)
	if not file:
		return false
	file.store_string(JSON.stringify(what, "", true, true))
	file.close()
	if FileAccess.file_exists(place):
		DirAccess.rename_absolute(place, place + ".old")
	return DirAccess.rename_absolute(place + ".new", place) == OK


## What was kept, or the one before if that can't be read, or nothing.
static func fetch(place: String) -> Dictionary:
	for copy: String in [place, place + ".old"]:
		if not FileAccess.file_exists(copy):
			continue
		var reader := JSON.new()
		if reader.parse(FileAccess.get_file_as_string(copy)) == OK and reader.data is Dictionary:
			return reader.data
	return {}
