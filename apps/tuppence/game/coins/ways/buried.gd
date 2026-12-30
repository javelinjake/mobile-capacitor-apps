class_name Buried
extends Way
## Treasure Cove. There's a chest under the coins. It's heavy, so it takes a while to shove to the edge,
## and it opens when it goes over: half in your pocket, half back on the pile in doubloons. A while later
## another one washes up.

const SPILLS := 12
const SPILL_EVERY := 0.05

var _dropped := 0
var _spilling := 0
var _spill_in := 0.0
var _each := 0.0
var _from := Vector3.ZERO


func filled() -> void:
	var at := Vector3(random.randf_range(-2.6, 2.6), Tuning.CHEST.y / 2.0 + 0.02, Tuning.SHELF_DEPTH + Tuning.CHEST.z / 2.0 + 0.1)
	# It was here before the coins were, so the ones in its way aren't.
	for coin: Coin in table.machine.coins.duplicate():
		var from := coin.now.origin - at
		if absf(from.x) < Tuning.CHEST.x / 2.0 + 0.5 and absf(from.z) < Tuning.CHEST.z / 2.0 + 0.5 and coin.now.origin.y < Tuning.CHEST.y + 0.3 and coin.now.origin.z > Tuning.SHELF_DEPTH:
			table.machine.take_out(coin)
	_bury(Transform3D(Basis.IDENTITY, at))


func _bury(at: Transform3D) -> void:
	_dropped = 0
	table.machine.add_coin(Tuning.Kind.CHEST, at, 0.0, false)


func chest() -> Coin:
	for coin in table.machine.coins:
		if coin.kind == Tuning.Kind.CHEST:
			return coin
	return null


func dropped(_coin: Coin, _x: float) -> void:
	if chest() == null:
		_dropped += 1
		if _dropped >= Config.CHEST_AFTER * int(table.play.setting("handful")):
			var turned := Basis(Vector3.UP, random.randf_range(-0.3, 0.3))
			_bury(Transform3D(turned, Vector3(random.randf_range(-3.0, 3.0), Tuning.SHELF_TOP + 2.2, 1.6)))
			happened.emit(&"chest_came", Vector3(0, Tuning.SHELF_TOP + 1.6, 1.6))


## What's in it if it opened now, in pence.
func holds() -> float:
	return table.play.coin_worth() * Config.CHEST_PAYS * trick(1.0) * table.play.power("way")


func won(coin: Coin) -> void:
	if coin.kind != Tuning.Kind.CHEST:
		return
	_spilling = SPILLS
	_spill_in = 0.0
	_each = holds() / 2.0 / SPILLS
	_from = Vector3(clampf(coin.now.origin.x, -3.6, 3.6), 1.0, Tuning.BED_END - 0.7)
	happened.emit(&"chest_opened", _from)


func tick(delta: float) -> void:
	_spill_in -= delta
	if _spilling > 0 and _spill_in <= 0.0:
		_spilling -= 1
		_spill_in += SPILL_EVERY
		var turn := Basis.from_euler(Vector3(random.randf() * TAU, random.randf() * TAU, 0))
		var gold := table.machine.add_coin(Tuning.Kind.GOLD, Transform3D(turn, _from), _each, false)
		table.machine.throw(gold, Vector3(random.randf_range(-3.4, 3.4), random.randf_range(8.0, 12.0), random.randf_range(-4.5, -1.5)))


func stop() -> void:
	_spilling = 0
