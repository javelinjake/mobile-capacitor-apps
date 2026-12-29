extends Node
## Plays the real game, screens and all, from a list of things to do, and takes pictures on the way.
## xvfb-run -a godot --fixed-fps 60 --path . robot/walk.tscn -- out=/tmp/walk do=1:shot:title,1.2:start,3:tap:270:300,5:shot:play
##
## Things to do: shot:name, start, heights, tap:x:y, money:pence, own:how_many, ducks:how_many, buy, settings, prizes, back, slow, quit

var _game: Game
var _list: Array[PackedStringArray] = []
var _out := "/tmp/walk"
var _steps := 0


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			_out = word.substr(4)
		if word.begins_with("do="):
			for one in word.substr(3).split(","):
				_list.append(one.split(":"))
	_game = (load("res://main.tscn") as PackedScene).instantiate()
	add_child(_game)


func _process(_delta: float) -> void:
	_steps += 1
	var next_shot := 1e9
	for one in _list:
		if one[1] == "shot":
			next_shot = minf(next_shot, float(one[0]) * 60.0)
	RenderingServer.render_loop_enabled = _steps >= next_shot - 5
	while _list and _steps >= float(_list[0][0]) * 60.0:
		await _do(_list.pop_front())
	if _list.is_empty():
		get_tree().quit()


func _do(one: PackedStringArray) -> void:
	match one[1]:
		"shot":
			await RenderingServer.frame_post_draw
			get_viewport().get_texture().get_image().save_png("%s_%s.png" % [_out, one[2]])
		"heights":
			# What the coins look like from above, and the blurred copy, to check the shading.
			for view: SubViewport in _game.stage.coins.find_children("*", "SubViewport", false, false):
				view.get_texture().get_image().save_png("%s_heights_%d.png" % [_out, view.size.x])
		"start":
			_game._title._play.pressed.emit()
		"tap":
			for down: bool in [true, false]:
				var touch := InputEventScreenTouch.new()
				touch.position = Vector2(float(one[2]), float(one[3]))
				touch.pressed = down
				_game.get_viewport().push_input(touch, true)
		"money":
			_game.play.money = float(one[2])
		"own":
			for upgrade in Upgrades.ALL.slice(0, int(one[2])):
				if upgrade.id not in _game.play.owned:
					_game.play.owned.append(upgrade.id)
			_game.table._apply_upgrades()
			_game.stage.show_upgrades(_game.play)
		"ducks":
			for prize in int(one[2]):
				_game.play.collect(prize)
		"buy":
			_game.hud.wanted.emit(_game.play.offers()[0].id)
		"settings":
			_game.hud.money.settings_asked.emit()
		"prizes":
			_game.hud.money.prizes_asked.emit()
		"back":
			_game._settings_page.close()
			_game._prize_page.close()
