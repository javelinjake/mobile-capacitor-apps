extends Node
## Plays a side stall, today's fifty or the last surprise the way somebody quite good would, and takes
## pictures on the way.
## xvfb-run -a godot --fixed-fps 60 --path . robot/stalls.tscn -- scene=duck_stall out=/tmp/duck shots=1,3,8

var _stall: Stall
var _scene := "duck_stall"
var _out := "/tmp/stall"
var _shots: Array[float] = [1.0, 4.0]
var _steps := 0
var _ends := 70.0
var _clumsy := 0.0


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		if word.begins_with("scene="):
			_scene = word.substr(6)
		elif word.begins_with("out="):
			_out = word.substr(4)
		elif word.begins_with("ends="):
			_ends = float(word.substr(5))
		elif word.begins_with("clumsy="):
			_clumsy = float(word.substr(7))
		elif word.begins_with("shots="):
			_shots.clear()
			for one in word.substr(6).split(",", false):
				_shots.append(float(one))
	var play := Play.new(RandomNumberGenerator.new())
	play.paid = true
	play.owned.assign(play.upgrades().map(func(upgrade: Dictionary) -> StringName: return upgrade.id))
	Store.write({"play": SaveGame.from(play, 0.0)})
	Route.next_door = _scene.ends_with("stall")
	_stall = (load("res://stalls/%s.tscn" % _scene) as PackedScene).instantiate()
	add_child(_stall)


func _process(_delta: float) -> void:
	_steps += 1
	var now := _steps / 60.0
	var next: float = _shots[0] if _shots else 1e9
	RenderingServer.render_loop_enabled = now >= next - 0.09
	if now >= next:
		_shots.pop_front()
		_take(next)
	if _steps == 90:
		for button: Button in _stall._before.find_children("*", "Button", true, false):
			button.pressed.emit()
			break
	if _stall.part == Stall.Part.GOING and _steps > 100:
		_play()
	if now > _ends or (_shots.is_empty() and _stall.part == Stall.Part.OVER and not _stall._after.visible == false):
		print("> %s: %d after %.0f s" % [_scene, _stall.score, now])
		get_tree().quit()


func _take(at: float) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s.png" % [_out, String.num(at, 1)])


func _play() -> void:
	if _stall is DuckStall:
		_hook()
	elif _stall is TinStall and _steps % 50 == 0:
		_throw()
	elif _stall is Rattle and _steps % 130 == 0:
		_touch(Vector2(300, 700))
	elif _stall is FiftyGo and _steps % 35 == 0:
		_touch(Vector2(randf_range(120, 420), 300))


func _touch(spot: Vector2, let_go := true) -> void:
	for down: bool in [true, false] if let_go else [true]:
		var touch := InputEventScreenTouch.new()
		touch.position = spot
		touch.pressed = down
		get_viewport().push_input(touch, true)


## Follows the nearest ring, a bit behind where it is, the way a finger does.
func _hook() -> void:
	var stall := _stall as DuckStall
	var best: DuckStall.Duck
	var near := 1e9
	for duck in stall._ducks:
		var far := duck.body.position.distance_to(stall._at)
		if duck.caught < 0.0 and far < near:
			near = far
			best = duck
	if best == null:
		return
	var ring := best.body.transform * Vector3(0, 1.1, 0.28)
	ring += Vector3(sin(_steps * 0.05), 0, cos(_steps * 0.037)) * _clumsy
	var spot := stall._eye.unproject_position(Vector3(ring.x, DuckStall.RING_AT, ring.z)) + Vector2(0, DuckStall.ABOVE)
	if stall._finger < 0:
		_touch(spot, false)
	var slide := InputEventScreenDrag.new()
	slide.position = spot
	get_viewport().push_input(slide, true)


func _throw() -> void:
	var stall := _stall as TinStall
	var low := Vector3.INF
	for tin in stall._tins:
		if not stall._down.has(tin) and tin.position.y < low.y:
			low = tin.position
	if low.y < 100.0:
		var off := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * _clumsy
		_touch(stall._eye.unproject_position(low + off))
