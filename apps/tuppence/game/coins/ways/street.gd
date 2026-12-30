class_name Street
extends Way
## Golden Mile. A couple of the gaps between the pins are lit up. A coin through one is worth double and
## brings another stretch of the front on, and a different gap lights up. All the way along, and that's
## the switch-on earned. Dad's coins don't count. He isn't looking.

class Gap:
	var at: Vector2
	var lit := false
	## Seconds since it last changed, for the look of it.
	var age := 9.0

var gaps: Array[Gap] = []


func prepare(_machine: CoinMachine) -> void:
	# Between neighbouring pins in the lower two rows, and between the end ones and the walls.
	for row: int in [1, 2]:
		var pins: Array = Tuning.PIN_ROWS[row]
		var y := Tuning.PIN_TOP - row * Tuning.PIN_DROP
		for i in pins.size() - 1:
			_add_gap((pins[i] + pins[i + 1]) / 2.0 * Tuning.PIN_GAP, y)
	for i in Config.LAMPS_LIT:
		_light_one(null)


func _add_gap(x: float, y: float) -> void:
	var gap := Gap.new()
	gap.at = Vector2(x, y)
	gaps.append(gap)


## Lights a gap that wasn't lit, and isn't the one that just went out.
func _light_one(but: Gap) -> void:
	var dark := gaps.filter(func(gap: Gap) -> bool: return not gap.lit and gap != but)
	var next: Gap = dark[random.randi_range(0, dark.size() - 1)]
	next.lit = true
	next.age = 0.0


func how_many_lit() -> int:
	return gaps.reduce(func(sum: int, gap: Gap) -> int: return sum + int(gap.lit), 0)


func tick(delta: float) -> void:
	for gap in gaps:
		gap.age += delta
	if how_many_lit() < int(trick(Config.LAMPS_LIT)):
		_light_one(null)
	for coin in table.machine.coins:
		if coin.landed or coin.by_dad or coin.done:
			continue
		for gap in gaps:
			if gap.lit and is_through(coin, gap):
				_hit(coin, gap)
				break


func is_through(coin: Coin, gap: Gap) -> bool:
	return coin.before.origin.y > gap.at.y and coin.now.origin.y <= gap.at.y and absf(coin.now.origin.x - gap.at.x) < Tuning.PIN_GAP / 2.0


func _hit(coin: Coin, gap: Gap) -> void:
	coin.done = true
	coin.worth *= pays(Config.LAMP_PAYS)
	gap.lit = false
	gap.age = 0.0
	_light_one(gap)
	table.play.add_charge(1.0)
	happened.emit(&"lamp", Vector3(gap.at.x, gap.at.y, Tuning.DROP_Z))


## How much of the front is lit, from 0 to 1.
func lit_up() -> float:
	return clampf(table.play.charge / table.play.party_takes(), 0.0, 1.0)
