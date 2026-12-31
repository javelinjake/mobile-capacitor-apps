extends Node
## Runs every test and stops with an error code if any fail. From this folder's parent:
## godot --headless --fixed-fps 60 --path . tests/run.tscn
## Add `-- rules` or `-- ground` for just one file, and `part=1/3` to share the tests between three
## copies running side by side.

const FILES := ["rules", "garden", "save", "ground", "digging", "controls", "finds", "walk", "game", "pace"]


func _ready() -> void:
	var only: Array[String] = []
	var part := 0
	var parts := 1
	for word in OS.get_cmdline_user_args():
		if word.begins_with("part="):
			part = int(word.get_slice("=", 1).get_slice("/", 0)) - 1
			parts = int(word.get_slice("/", 1))
		else:
			only.append(word)
	var crashes := Crashes.new()
	OS.add_logger(crashes)
	var turn := -1
	var passed := 0
	var failed := 0
	for file: String in FILES:
		if only and file not in only:
			continue
		var script: GDScript = load("res://tests/%s_test.gd" % file)
		for method in script.get_script_method_list():
			if not method.name.begins_with("test_"):
				continue
			turn += 1
			if turn % parts != part:
				continue
			# The same every time, so a test that passes keeps passing.
			seed(5)
			var test: Check = script.new()
			add_child(test)
			await test.call(method.name)
			for crash in crashes.since():
				test.failures.append("CRASHED: " + crash)
			var title: String = "%s: %s" % [file, method.name.trim_prefix("test_").replace("_", " ")]
			if test.failures.is_empty():
				passed += 1
				print("  ok    ", title)
			else:
				failed += 1
				print("  FAIL  ", title)
				for failure in test.failures:
					print("          ", failure)
			test.queue_free()
			await get_tree().process_frame
	OS.remove_logger(crashes)
	print("%d passed, %d failed" % [passed, failed])
	get_tree().quit(1 if failed or passed == 0 else 0)
