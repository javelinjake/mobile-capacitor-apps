extends Node3D
## How alive the machine looks: what a player sees move, second by second.
## godot --headless --fixed-fps 60 --path . robot/life.tscn -- every=1.2 for=60 skip=0 stop=30
## It taps this often, counts for this long once it has skipped the start, and can stop tapping part way.
##
## Look for: coins off the shelf and over the front soon after the start, no long wait between them,
## and a bed that's hardly ever still.

var _table: Table
var _random := RandomNumberGenerator.new()
var _every := 1.2
var _for := 60.0
var _skip := 0.0
var _stop := INF
var _now := 0.0
var _next := 0.5
var _off_shelf := PackedFloat32Array()
var _off_front := PackedFloat32Array()
var _lost := 0
var _was_up := {}
var _at := {}
var _still := 0
var _looks := 0
var _moved := 0.0
var _tick := 0.0
var _best := 0


func _ready() -> void:
	_random.seed = 1
	for word in OS.get_cmdline_user_args():
		if word.begins_with("every="):
			_every = float(word.substr(6))
		if word.begins_with("for="):
			_for = float(word.substr(4))
		if word.begins_with("skip="):
			_skip = float(word.substr(5))
		if word.begins_with("stop="):
			_stop = float(word.substr(5))
		if word.begins_with("seed="):
			_random.seed = int(word.substr(5))
	_table = Table.new(Play.new(_random), _random)
	add_child(_table)
	_table.won.connect(func(_coin: Coin, _first_one: bool) -> void:
		if _now > _skip:
			_off_front.append(_now - _skip)
	)
	_table.lost.connect(func(_coin: Coin) -> void:
		if _now > _skip:
			_lost += 1
	)


func _physics_process(delta: float) -> void:
	_now += delta
	if _now >= _next and _now < _stop:
		_next = _now + _every * _random.randf_range(0.8, 1.2)
		_table.drop_at(_random.randf_range(-4.0, 4.0))
	_tick += delta
	var look := _tick >= 1.0
	if look:
		_tick = 0.0
	var bed := 0
	var moved := 0
	for coin in _table.machine.coins:
		var at := coin.now.origin
		var up := at.y > Tuning.SHELF_TOP - 0.1
		if _was_up.get(coin.id, false) and not up and _now > _skip:
			_off_shelf.append(_now - _skip)
		_was_up[coin.id] = up
		if look and not up and not coin.won:
			bed += 1
			if _at.has(coin.id) and (at - _at[coin.id]).length() > 0.04:
				moved += 1
			_at[coin.id] = at
	if look and _now > _skip:
		_looks += 1
		_moved += float(moved) / maxf(bed, 1)
		if moved < 4:
			_still += 1
	_best = maxi(_best, _table.fall.within_a_second())
	if _now > _skip + _for:
		print("off the shelf: %d, first after %.1f s, longest wait %.1f s" % [_off_shelf.size(), _first(_off_shelf), _longest_wait(_off_shelf)])
		print("over the front: %d, first after %.1f s, longest wait %.1f s, most at once %d" % [_off_front.size(), _first(_off_front), _longest_wait(_off_front), _best])
		print("the bed: still for %d%% of seconds, %d%% of its coins moving on average" % [100 * _still / _looks, roundi(100.0 * _moved / _looks)])
		print("out of the sides: %d. Left in: %d" % [_lost, _table.machine.coins.size()])
		get_tree().quit()


func _first(times: PackedFloat32Array) -> float:
	return times[0] if times else 999.0


func _longest_wait(times: PackedFloat32Array) -> float:
	var last := 0.0
	var most := 0.0
	for time in times:
		most = maxf(most, time - last)
		last = time
	return maxf(most, _for - last)
