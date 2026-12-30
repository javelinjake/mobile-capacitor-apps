extends Check
## The pictures are drawn by Blender from their own copy of the measurements. If the two drift apart,
## coins would slide about in mid-air.


func test_the_pictures_and_the_physics_agree() -> void:
	# 1. Set up: read the numbers out of the art script. It isn't there in an exported game.
	var script := FileAccess.get_file_as_string(ProjectSettings.globalize_path("res://").path_join("../art/kit.py"))
	var wanted := {
		"WIDTH, SHELF_TOP, SHELF_DEPTH, STROKE, BED_DEPTH, SLOT": [Tuning.WIDTH, Tuning.SHELF_TOP, Tuning.SHELF_DEPTH, Tuning.STROKE, Tuning.BED_DEPTH, Tuning.SLOT],
		"BOARD_Z, RAMP_TOP, RAMP_FOOT": [Tuning.BOARD_Z, Tuning.RAMP_TOP, Tuning.RAMP_FOOT],
		"PIN_GAP, PIN_TOP, PIN_DROP": [Tuning.PIN_GAP, Tuning.PIN_TOP, Tuning.PIN_DROP],
	}
	for names: String in wanted:
		# 2. Do one thing: find the line.
		var line := script.substr(script.find(names + " = ") + names.length() + 3).get_slice("\n", 0)
		# 3. Check.
		var found := Array(line.split(", ")).map(func(part: String) -> float: return part.to_float())
		same(found, wanted[names], names)
