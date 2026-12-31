extends Node
## Has the robot play for a while and prints what happened when.
## godot --headless --path . robot/play.tscn -- minutes=20 [seed=3] [slow=1.4] [deep=100 spade=8 bucket=6 lamp=5 winch=5]


func _ready() -> void:
	var said := {}
	for word in OS.get_cmdline_user_args():
		said[word.get_slice("=", 0)] = float(word.get_slice("=", 1))
	var player := Player.new()
	add_child(player)
	player.slow = said.get("slow", 1.0)
	player.begin(int(said.get("seed", 7)), said.get("deep", 0.0), {
		"spade": said.get("spade", 0), "bucket": said.get("bucket", 0), "lamp": said.get("lamp", 0), "winch": said.get("winch", 0),
	})
	await player.play(said.get("minutes", 10.0))
	var line := ""
	var last := -1.0
	for each: Array in player.events:
		if each[0] != last and line != "":
			print(line)
			line = ""
		last = each[0]
		line = "%3d:%02d  %5.1f m  " % [int(last) / 60, int(last) % 60, each[1]] + each[2] if line == "" else line + ", " + each[2]
	print(line)
	var all := player.clock
	print(" %d minutes, %.1f m, %d trips, levels %s. Digging %d%%, rides %d%%, up top %d%%." % [all / 60, player.game.deepest, player.game.trips, player.game.levels, player.spent.dig / all * 100, player.spent.ride / all * 100, player.spent.top / all * 100])
	get_tree().quit()
