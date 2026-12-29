extends Node
## Plays the real game, screens and all, from a list of things to do, and takes pictures on the way.
## xvfb-run -a godot --fixed-fps 60 --path . robot/walk.tscn -- out=/tmp/walk do=1:shot:title,1.2:start,3:tap:270:300,5:shot:play
##
## Things to do: shot:name, start, heights, tap:x:y, money:pence, own:how_many, prizes_won:how_many, buy, settings,
## prizes, words:page, next_door, away:pence, party, gull, shoo, dare, dare_yes, bang, onward, last_drop, back, quit
## Add machine=3 to begin on the third.

var _game: Game
var _list: Array[PackedStringArray] = []
var _out := "/tmp/walk"
var _steps := 0
var _machine := 0


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			_out = word.substr(4)
		if word.begins_with("machine="):
			_machine = int(word.substr(8)) - 1
		if word.begins_with("do="):
			for one in word.substr(3).split(","):
				_list.append(one.split(":"))
	if _machine:
		var play := Play.new(RandomNumberGenerator.new())
		play.paid = true
		play.start_machine(_machine)
		Store.write({"play": play.to_save(0.0)})
	else:
		Store.wipe()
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
			_game.pages.home._play.pressed.emit()
		"tap":
			for down: bool in [true, false]:
				var touch := InputEventScreenTouch.new()
				touch.position = Vector2(float(one[2]), float(one[3]))
				touch.pressed = down
				_game.get_viewport().push_input(touch, true)
		"money":
			_game.play.money = float(one[2])
		"own":
			for upgrade: Dictionary in _game.play.upgrades().slice(0, int(one[2])):
				_game.table.give(upgrade.id)
			_game.stage.show_upgrades(_game.play)
		"prizes_won":
			for prize in int(one[2]):
				_game.play.collect(prize)
		"buy":
			_game.hud.wanted.emit(_game.play.offers()[0].id)
		"settings":
			_game.pages.open_settings()
		"prizes":
			_game.pages.open_prizes()
		"words":
			_game.pages.settings_page.words_asked.emit(one[2])
		"next_door":
			_game.pages.open_next_door()
		"away":
			_game.pages.away.show_pay(_game.play, float(one[2]), 20000.0)
		"party":
			_game.play.charge = _game.play.about().party.takes
			_game.hud.party_asked.emit()
		"gull":
			_game.table.extras.gull.hurry()
		"shoo":
			_game.table.extras.shoo()
		"dare":
			_game.table.extras.dares.hurry()
		"dare_yes":
			_game.hud.dare.accepted.emit()
		"bang":
			_game.hud.bang_asked.emit()
		"onward":
			_game.pages.end.onward_asked.emit()
		"last_drop":
			_game.pages.finale._part = Finale.Part.DROP
			_game.pages.finale._news.leave()
		"back":
			_game.pages.go_back()
