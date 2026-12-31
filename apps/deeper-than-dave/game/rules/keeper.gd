class_name Keeper
extends RefCounted
## Keeps the hole on the phone: this save and the one before it. Each is written somewhere else first and then moved
## into place, and says how to check it's whole, so being switched off half way through costs a trip at the most.

const MARK := 0x44415645

var path := "user://hole.dat"


func _init(where := "user://hole.dat") -> void:
	path = where


func save(kept: Dictionary) -> bool:
	var bytes := var_to_bytes(kept)
	var file := FileAccess.open(path + ".new", FileAccess.WRITE)
	if not file:
		return false
	file.store_32(MARK)
	file.store_32(bytes.size())
	file.store_buffer(bytes.compress(FileAccess.COMPRESSION_ZSTD))
	var fine := file.get_error() == OK
	file.close()
	if not fine or _read(path + ".new").is_empty():
		return false
	if FileAccess.file_exists(path):
		DirAccess.rename_absolute(path, path + ".old")
	return DirAccess.rename_absolute(path + ".new", path) == OK


## The newest one that's whole, or nothing.
func open() -> Dictionary:
	for each: String in [path, path + ".old"]:
		var kept := _read(each)
		if not kept.is_empty():
			return kept
	return {}


static func _read(from: String) -> Dictionary:
	var file := FileAccess.open(from, FileAccess.READ)
	if not file or file.get_length() < 9 or file.get_32() != MARK:
		return {}
	var size := file.get_32()
	var bytes := file.get_buffer(file.get_length() - 8).decompress(size, FileAccess.COMPRESSION_ZSTD)
	if bytes.size() != size:
		return {}
	var kept: Variant = bytes_to_var(bytes)
	return kept if kept is Dictionary and (kept as Dictionary).has("game") else {}


func forget() -> void:
	for each: String in [path, path + ".old", path + ".new"]:
		if FileAccess.file_exists(each):
			DirAccess.remove_absolute(each)
