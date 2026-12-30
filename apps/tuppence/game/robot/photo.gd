extends Node3D
## Takes pictures of the machine part way through a game, to look at and for the store.
## xvfb-run -a godot --fixed-fps 60 --path . robot/photo.tscn -- out=/tmp/photo machine=2 own=5 at=3,6

var _table: Table
var _stage: Stage
var _random := RandomNumberGenerator.new()
var _shots: Array[int] = [180]
var _out := "/tmp/photo"
var _steps := 0


func _ready() -> void:
	_random.seed = 3
	var play := Play.new(_random)
	for word in OS.get_cmdline_user_args():
		if word.begins_with("machine="):
			play.start_machine(int(word.substr(8)) - 1)
		if word.begins_with("own="):
			for upgrade: Dictionary in play.upgrades().slice(0, int(word.substr(4))):
				play.owned.append(upgrade.id)
		if word.begins_with("out="):
			_out = word.substr(4)
		if word.begins_with("at="):
			_shots.assign(Array(word.substr(3).split(",")).map(func(second: String) -> int: return roundi(float(second) * 60.0)))
	_table = Table.new(play, _random)
	add_child(_table)
	_stage = Stage.new(_table)
	add_child(_stage)
	_stage.show_upgrades(play)


func _physics_process(_delta: float) -> void:
	_steps += 1
	if _steps % 50 == 0:
		_table.drop_at(_random.randf_range(-4.0, 4.0))
	# Drawing is slow without a graphics card, so only the frames just before a picture are drawn.
	RenderingServer.render_loop_enabled = _shots.any(func(shot: int) -> bool: return _steps >= shot - 5 and _steps <= shot)
	if _steps in _shots:
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s_%d.png" % [_out, _steps])
		if _steps >= _shots.max():
			get_tree().quit()
