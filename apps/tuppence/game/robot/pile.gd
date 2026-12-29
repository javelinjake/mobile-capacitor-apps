extends Node3D
## Plays a machine until the coins look lived in, then keeps where they are for the game to open with.
## godot --headless --fixed-fps 60 --path . robot/pile.tscn

const START_WITH := 200
const MINUTES := 6.0

var _machine := CoinMachine.new()
var _random := RandomNumberGenerator.new()
var _steps := 0


func _ready() -> void:
	_random.seed = 5
	add_child(_machine)
	for i in START_WITH:
		var top := i % 2 == 0
		var z := _random.randf_range(0.6, Tuning.SHELF_DEPTH - 0.3) if top else _random.randf_range(Tuning.SHELF_DEPTH + 2.3, Tuning.BED_END - 0.6)
		var at := Vector3(_random.randf_range(-4.4, 4.4), (1.7 if top else 0.2) + i * 0.02, z)
		_machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(Basis.IDENTITY, at), 2.0, false)


func _physics_process(_delta: float) -> void:
	_steps += 1
	var minutes := _steps / 3600.0
	if _steps % 45 == 0 and minutes < MINUTES:
		var at := Vector3(_random.randf_range(-Tuning.DROP_REACH, Tuning.DROP_REACH), Tuning.DROP_Y, Tuning.DROP_Z)
		_machine.add_coin(Tuning.Kind.TUPPENCE, Transform3D(Basis(Vector3.RIGHT, PI / 2.0), at), 2.0)
	# Stop once the last coins have settled and the shelf is back where a new machine starts it.
	if minutes > MINUTES + 0.2 and _machine.shelf_now < 0.001:
		var places: Array[Transform3D] = []
		for coin in _machine.coins:
			if coin.now.origin.y > 0.0:
				places.append(coin.now)
		Pile.save_all(places)
		print("kept %d coins" % places.size())
		get_tree().quit()
