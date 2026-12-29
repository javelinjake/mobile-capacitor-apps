extends Node3D
## Works out what everything should cost. For each upgrade in turn it plays the machine as it is by then,
## sees what that earns, and prices the upgrade so the wait for it is as long as it should be.
## godot --headless --fixed-fps 60 --path . robot/prices.tscn -- machine=2 look=150
##
## Then put the prices in rules/machines.gd and run robot/play_through.tscn to check the times.

## How long each machine should take, in minutes, and how that's shared out between its twelve upgrades.
const MINUTES: Array[float] = [12, 34, 48, 62, 78]
const SHARES: Array[float] = [0.022, 0.032, 0.045, 0.057, 0.069, 0.080, 0.090, 0.096, 0.101, 0.108, 0.115, 0.185]
const SETTLES := 25.0

var _table: Table
var _random := RandomNumberGenerator.new()
var _thumb: Thumb
var _look := 150.0
var _machine := 0
var _since := 0.0
var _earned := 0.0
var _step := 0
var _costs: Array[String] = []


func _ready() -> void:
	_random.seed = 4
	for word in OS.get_cmdline_user_args():
		if word.begins_with("machine="):
			_machine = int(word.substr(8)) - 1
		if word.begins_with("look="):
			_look = float(word.substr(5))
	var play := Play.new(_random)
	play.start_machine(_machine)
	# You arrive with what you've won so far: about four of each machine's five.
	for prize in _machine * Prizes.EACH:
		if prize % Prizes.EACH:
			play.collect(prize)
	_table = Table.new(play, _random)
	add_child(_table)
	_thumb = Thumb.new(_table, _random)
	_table.won.connect(func(coin: Coin, _first_one: bool) -> void:
		if _since > SETTLES:
			_earned += coin.paid
	)


func _physics_process(delta: float) -> void:
	_since += delta
	_thumb.play()
	if _since < SETTLES + _look:
		return
	var upgrade: Dictionary = _table.play.upgrades()[_step]
	var a_second := _earned / _look
	var cost := _round(a_second * MINUTES[_machine] * 60.0 * SHARES[_step])
	_costs.append(str(cost))
	print("%-26s earning %10s a minute, wait %4.0f s, cost %9d  %s" % [upgrade.name, Money.say(a_second * 60.0), MINUTES[_machine] * 60.0 * SHARES[_step], cost, Money.say(cost)])
	_step += 1
	_since = 0.0
	_earned = 0.0
	if _step >= _table.play.upgrades().size():
		print("COSTS ", Machines.ALL[_machine].id, " ", ",".join(_costs))
		get_tree().quit()
		return
	_table.give(upgrade.id)


## Two figures, the second a 0 or a 5 once there are enough of them, like prices in a shop.
static func _round(pence: float) -> int:
	var step := pow(10.0, floorf(log(maxf(pence, 1.0)) / log(10.0)) - 1.0)
	if step < 1.0:
		return maxi(roundi(pence / 2.0) * 2, 2)
	return roundi(roundf(pence / step / 5.0) * 5.0 * step) if pence / step > 30.0 else roundi(roundf(pence / step) * step)
