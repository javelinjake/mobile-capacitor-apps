class_name Pile
## The coins a machine opens with. Letting 180 coins settle takes a phone a few seconds, so
## `robot/pile.tscn` plays a machine for a while and keeps how they ended up.

const PATH := "res://coins/pile.json"


static func load_all() -> Array[Transform3D]:
	var found: Array[Transform3D] = []
	var rows: Variant = JSON.parse_string(FileAccess.get_file_as_string(PATH))
	if rows is Array:
		for row: Array in rows:
			found.append(Transform3D(Basis(Quaternion(row[3], row[4], row[5], row[6]).normalized()), Vector3(row[0], row[1], row[2])))
	return found


static func save_all(places: Array[Transform3D], path := PATH) -> void:
	var rows := PackedStringArray()
	for place in places:
		var turn := place.basis.get_rotation_quaternion()
		var numbers: Array[float] = [place.origin.x, place.origin.y, place.origin.z, turn.x, turn.y, turn.z, turn.w]
		rows.append("[%s]" % ",".join(numbers.map(func(n: float) -> String: return String.num(n, 4))))
	FileAccess.open(path, FileAccess.WRITE).store_string("[\n%s\n]\n" % ",\n".join(rows))
