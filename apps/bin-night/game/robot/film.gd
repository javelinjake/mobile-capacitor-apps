extends Node3D
## Plays a garden the way the solver did, and takes pictures along the way.
##   -- 2 at=1,2.5,4 out=/tmp/film.png size=390x844 [way=0,0,1,…] [every=1.0] [look=x,y,across] [bang=2]
## Run it with --fixed-fps 30, so a slow computer doesn't change what happens.

var stage := Stage.new()
var night: Night
var way: Array = []
var ats := PackedFloat64Array()
var out := "/tmp/film.png"
## Look here instead of at him: x, y and how much of the garden across.
var spot := PackedFloat64Array()
## When to drop something.
var bang := INF
var shots: Array[Image] = []
var _time := 0.0
var _step := 0
var _busy := false


func _ready() -> void:
	var no := 2
	var size := Vector2i(390, 844)
	var every := 0.0
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			out = word.substr(4)
		elif word.begins_with("at="):
			for one in word.substr(3).split(","):
				ats.append(float(one))
		elif word.begins_with("every="):
			every = float(word.substr(6))
		elif word.begins_with("way="):
			for one in word.substr(4).split(","):
				way.append(int(one))
		elif word.begins_with("look="):
			for one in word.substr(5).split(","):
				spot.append(float(one))
		elif word.begins_with("bang="):
			bang = float(word.substr(5))
		elif word.begins_with("size="):
			size = Vector2i(int(word.substr(5).get_slice("x", 0)), int(word.substr(5).get_slice("x", 1)))
		else:
			no = int(word)
	get_window().size = size
	if not way:
		way = Ways.all().get(str(no), [])
	if every > 0.0:
		for i in 8:
			ats.append(every * (i + 1))
	night = Night.new(Garden.number(Street.place(no)))
	add_child(stage)
	var start := Time.get_ticks_msec()
	stage.begin(night)
	print("built in %d ms" % (Time.get_ticks_msec() - start))
	RenderingServer.render_loop_enabled = false


func _process(delta: float) -> void:
	if _busy:
		return
	_time += delta
	while night.time < _time and night.over == Night.Over.NOT_YET:
		var turn := _step / Ways.HELD
		var move: Array = Ways.MOVES[way[turn]] if turn < way.size() else Ways.MOVES[0]
		stage.before_step()
		if night.time > bang:
			bang = INF
			night.noise = 99.0
			night.quiet_for = 0.0
		night.step(move[0], move[1], move[2])
		stage.stepped()
		_step += 1
	stage.draw(1.0 - (night.time - _time) / Night.STEP, delta)
	if spot:
		var size := get_viewport().get_visible_rect().size
		stage.eye.position = Vector3(spot[0], spot[1], spot[2] * size.y / size.x * 0.5 / tan(deg_to_rad(stage.eye.fov) * 0.5))
	if shots.size() < ats.size() and _time >= ats[shots.size()]:
		await _snap()


func _snap() -> void:
	_busy = true
	RenderingServer.render_loop_enabled = true
	for i in 2:
		await RenderingServer.frame_post_draw
	shots.append(get_viewport().get_texture().get_image())
	RenderingServer.render_loop_enabled = false
	_busy = false
	if shots.size() < ats.size():
		return
	print("over %d, got %d, draws %d, triangles %d" % [night.over, night.got, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)])
	var size := shots[0].get_size()
	var across := mini(4, shots.size())
	var all := Image.create(size.x * across, size.y * ceili(shots.size() / float(across)), false, shots[0].get_format())
	for i in shots.size():
		all.blit_rect(shots[i], Rect2i(Vector2i.ZERO, size), Vector2i(i % across * size.x, i / across * size.y))
	all.save_png(out)
	get_tree().quit()
