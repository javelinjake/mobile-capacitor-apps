class_name TrainView
extends WayView
## The Ghost Train: the engine, its carriages, whatever's aboard, and lights that aren't to be trusted.

const HIGH := 2.31
const FORWARD := 0.5
const SHOWN := 14
const STEP := 1.0 / 60.0

var _way: Train
var _engine: MeshInstance3D
var _carriages: Array[MeshInstance3D] = []
## The coins in each carriage.
var _loads: Array[Array] = []
var _sign := Label3D.new()
var _puff_in := 0.0
var _clock := 0.0
var _flicker_in := 9.0
var _flicker := 0.0


func _init(way: Train) -> void:
	_way = way


func begin() -> void:
	_engine = _solid("engine", stage.paint(Looks.TRAIN))
	var tub := stage.paint(Looks.CARRIAGE)
	for i in 3:
		_carriages.append(_solid("carriage", tub))
		_loads.append(_fill(_carriages[i], i))
	_sign.font = Style.bungee
	_sign.font_size = 96
	_sign.pixel_size = 0.0075
	_sign.outline_size = 30
	_sign.outline_modulate = Color("#1B1234")
	_sign.modulate = Color("#C6F76A")
	_sign.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	_sign.no_depth_test = true
	add_child(_sign)


## Coins lying about in a carriage, ready to be shown one at a time.
func _fill(carriage: MeshInstance3D, number: int) -> Array:
	var coins := []
	var shape := Shapes.mesh("coin")
	for i in SHOWN:
		var coin := MeshInstance3D.new()
		coin.mesh = shape
		coin.material_override = stage.coins.metal
		var turn := i * 2.4 + number
		var out := 0.10 + 0.34 * fposmod(i * 0.618, 1.0)
		coin.position = Vector3(cos(turn) * out * 1.5, -0.13 + i * 0.045, sin(turn) * out * 0.45)
		# How thick it is tells the shader which coin it is. See coin_view.gd.
		var thick := 1.0 + (0.02 + fposmod(i * 0.37 + number * 0.2, 1.0) * 0.96) * CoinView.TELL
		coin.basis = Basis.from_euler(Vector3(sin(i * 3.1) * 0.32, turn, cos(i * 1.7) * 0.32)).scaled_local(Vector3(0.82, thick, 0.82))
		carriage.add_child(coin)
		coins.append(coin)
	return coins


func _process(delta: float) -> void:
	_clock += delta
	_flicker_lights(delta)
	if _way.table.ending:
		_run_away(_way.table.ending)
		return
	var shown := _way.is_running
	_engine.visible = shown
	var x := _way.x + Config.TRAIN_SPEED * (Engine.get_physics_interpolation_fraction() - 1.0) * STEP
	_put(_engine, x, 0)
	for i in _carriages.size():
		_carriages[i].visible = shown and i < _way.carriages
		_put(_carriages[i], x - Train.LONG * (i + 1), i + 1)
		for j in SHOWN:
			_loads[i][j].visible = shown and i < _way.aboard.size() and j < _way.aboard[i]
	var many := _way.how_many_aboard() if shown else 0
	_sign.visible = many > 1
	_sign.text = "x%s" % String.num(_way.times(many), 1)
	_sign.position = Vector3(clampf(x - Train.LONG * (1.0 + (_way.carriages - 1) / 2.0), -3.8, 3.8), HIGH + 1.15, FORWARD)
	_puff_in -= delta
	if shown and _puff_in <= 0.0 and absf(x) < 5.0:
		_puff_in = 0.16
		stage.show_of.bits.add(Vector3(x + 0.42, HIGH + 0.95, FORWARD), Vector3(-0.8, 1.1, 0.0), 0.9, Vector2(0.3, 1.0), Color(0.86, 0.94, 0.88, 0.55))


## Faster every time it comes past, and then it doesn't make the corner.
func _run_away(ending: Ending) -> void:
	var turn := 0
	while turn < Ending.PASSES.size() - 1 and ending.age >= Ending.PASSES[turn + 1]:
		turn += 1
	_sign.visible = false
	var off := ending.is_letting_go()
	var share := clampf((ending.age - Ending.PASSES[turn]) / (Ending.PASSES[turn + 1] - Ending.PASSES[turn]), 0.0, 1.0) if not off else 1.0
	var gone := ending.age - Ending.PASSES[-1]
	for i in 4:
		var piece: MeshInstance3D = _engine if i == 0 else _carriages[i - 1]
		piece.visible = gone < 1.6
		if not off:
			_put(piece, -Tuning.WIDTH / 2.0 - Train.LONG + share * (Tuning.WIDTH + Train.LONG * 5.0) - Train.LONG * i, i)
			continue
		# Off the rails, end over end and out through the front, one after another.
		var t := maxf(gone - i * 0.13, 0.0)
		piece.position = Vector3(3.4 - i * 1.9 - t * 1.6, HIGH + 5.0 * t - 11.0 * t * t, FORWARD + 11.0 * t)
		piece.basis = Basis.from_euler(Vector3(t * 7.0, t * 2.0 + i, t * (5.0 - i * 3.0)))


func _put(piece: MeshInstance3D, x: float, number: int) -> void:
	piece.rotation = Vector3.ZERO
	piece.position = Vector3(x, HIGH + absf(sin(_clock * 9.0 + number * 1.3)) * 0.035, FORWARD)
	piece.rotation.z = sin(_clock * 7.0 + number * 2.0) * 0.012


## Now and then the lights dip, all at once, for no reason anybody can find.
func _flicker_lights(delta: float) -> void:
	_flicker_in -= delta
	if _flicker_in <= 0.0:
		_flicker_in = randf_range(9.0, 24.0)
		_flicker = 0.7
	_flicker = maxf(_flicker - delta, 0.0)
	light = 1.0 if stage.show_of.calm or _flicker <= 0.0 or sin(_flicker * 39.0) * sin(_flicker * 17.0) > 0.12 else 0.45
