class_name MachineGo
extends Stall
## A go on one of the machines that isn't part of your own game on it. Today's fifty is one and the last
## surprise is the other. It's a stall, with a real machine where the painted backdrop would be.

var _table: Table
var _stage: Stage
var _fingers: Fingers
var _random := RandomNumberGenerator.new()


## The game the machine's playing.
func own_play() -> Play:
	return _play


func _paint_backdrop() -> void:
	var play := own_play()
	Style.wear(play.machine)
	_table = Table.new(play, _random)
	add_child(_table)
	_stage = Stage.new(_table)
	add_child(_stage)
	_stage.show_upgrades(play)
	_stage.eye.allow_shake = _settings.shake
	_stage.bulbs.calm = _settings.calm_lights
	_stage.show_of.calm = _settings.calm_lights
	# It waits for you.
	PhysicsServer3D.set_active(false)
	_table.process_mode = Node.PROCESS_MODE_DISABLED
	_fingers = Fingers.new(_stage, _table, _settings)
	add_child(_fingers)
	_table.machine.coin_landed.connect(func(coin: Coin, hard: float) -> void: _sounds.knock(coin, hard))
	_table.won.connect(_coin_won)


## How much of the bottom of the screen the machine leaves free.
func room_below() -> float:
	return 60.0


func begin() -> void:
	PhysicsServer3D.set_active(true)
	_table.process_mode = Node.PROCESS_MODE_INHERIT


func _coin_won(coin: Coin, _first: bool) -> void:
	_sounds.win(coin)
	_pops.coin_won(_stage.on_screen(coin.now.origin), coin.paid, coin.kind)


func _process(delta: float) -> void:
	super(delta)
	_fingers.listening = part == Part.GOING
	_stage.fit(Style.insets(get_viewport()).x + 90.0, room_below() + Style.insets(get_viewport()).y)
	_sounds.tick(delta, _table.machine.works.how_fast(), part != Part.ASKING)
