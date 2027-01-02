extends Node
## Proves a garden can be cleaned out without anybody knowing. `solve.sh` runs it on several at once.
##   godot --headless --path . solver/solve.tscn -- 14            one garden, all of it, nobody knowing
##   godot --headless --path . solver/solve.tscn -- 14 bare       every bone, never mind the lights
##   ... keep=200    keeps more ways open at once, for when it can't find one
##   ... write       puts what it found in ways.json


func _ready() -> void:
	var words := OS.get_cmdline_user_args()
	var numbers: Array[int] = []
	var keep := 60
	for word in words:
		if word.is_valid_int():
			numbers.append(int(word))
		elif word.begins_with("keep="):
			keep = int(word.get_slice("=", 1))
	for no in numbers:
		var search := Search.new()
		search.keep = keep
		search.clean = "bare" not in words
		search.shoe = search.clean
		var began := Time.get_ticks_msec()
		var way := search.find(Garden.number(Street.place(no)))
		var took := (Time.get_ticks_msec() - began) / 1000.0
		if way.is_empty():
			print("%d: NO WAY. Got %d by %.1f, %.1f. (%d tried, %.0fs)" % [no, search.best_got, search.best_at.x, search.best_at.y, search.tried, took])
			continue
		print("%d: %.1f seconds, shaky %d in 200. (%d tried, %.0fs)" % [no, way.size() * 0.2, Ways.shaky(Street.place(no), way), search.tried, took])
		print("   ", way)
		if "write" in words:
			_write(no, way)
	get_tree().quit()


## Each goes in its own file, so four copies of this can't write over each other. `solve.sh` puts them together.
func _write(no: int, way: PackedByteArray) -> void:
	var file := FileAccess.open("res://solver/found_%d.json" % no, FileAccess.WRITE)
	file.store_string(JSON.stringify(Array(way)))
