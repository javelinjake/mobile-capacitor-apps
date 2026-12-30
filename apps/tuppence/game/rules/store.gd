class_name Store
## Keeps the game and the settings on the phone. Writes to a second file and swaps it in, so a phone
## that dies half way through a save still has the old one.

const PATH := "user://tuppence.json"


static func write(data: Dictionary, path := PATH) -> bool:
	var spare := path + ".new"
	var file := FileAccess.open(spare, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify(data))
	file.close()
	return DirAccess.rename_absolute(spare, path) == OK


## An empty dictionary if there is no save, or it can't be read.
static func read(path := PATH) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var reader := JSON.new()
	if reader.parse(FileAccess.get_file_as_string(path)) != OK:
		return {}
	return reader.data if reader.data is Dictionary else {}


static func wipe(path := PATH) -> void:
	if FileAccess.file_exists(path):
		DirAccess.remove_absolute(path)
