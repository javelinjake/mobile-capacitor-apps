extends Node3D
## How each machine's own trick is going: plays one for a few minutes with everything it has part way
## through, and prints how often the trick came off and what share of the money it made.
## godot --headless --fixed-fps 60 --path . robot/tricks.tscn -- machine=2 minutes=4 own=6 tries=0.6

var _table: Table
var _thumb: Thumb
var _random := RandomNumberGenerator.new()
var _minutes := 4.0
var _happened := {}
var _first_time := {}
var _dropped := {}
var _down: Array[float] = []
var _start := 0


func _ready() -> void:
	_random.seed = 3
	var machine := 0
	var own := 0
	var tries := 0.6
	for word in OS.get_cmdline_user_args():
		if word.begins_with("machine="):
			machine = int(word.substr(8)) - 1
		if word.begins_with("minutes="):
			_minutes = float(word.substr(8))
		if word.begins_with("own="):
			own = int(word.substr(4))
		if word.begins_with("tries="):
			tries = float(word.substr(6))
	var play := Play.new(_random)
	play.start_machine(machine)
	for upgrade: Dictionary in play.upgrades().slice(0, own):
		play.owned.append(upgrade.id)
	_table = Table.new(play, _random)
	add_child(_table)
	_thumb = Thumb.new(_table, _random)
	_thumb.tries = tries
	_start = _table.machine.coins.size()
	_table.way.happened.connect(func(what: StringName, _at: Vector3) -> void:
		_happened[what] = _happened.get(what, 0) + 1
		if not _first_time.has(what):
			_first_time[what] = roundi(play.seconds)
		if what == &"train_paid":
			print("  train: %d aboard, %.1f times" % [_table.way.paid_for, _table.way.paid_times])
		if what == &"chest_opened" or what == &"chest_came":
			print("  %s at %d s" % [what, play.seconds])
	)
	_table.extras.party_started.connect(func() -> void: _happened[&"party"] = _happened.get(&"party", 0) + 1)
	_table.dropped.connect(func(coin: Coin, _by_dad: bool) -> void: _dropped[coin.id] = coin)


func _physics_process(_delta: float) -> void:
	_thumb.play()
	for id: int in _dropped.keys():
		var coin: Coin = _dropped[id]
		if coin.now.origin.y < Tuning.SHELF_TOP + 0.75 and coin.now.origin.z > 0.1:
			_down.append(coin.age)
			_dropped.erase(id)
		elif coin.age > 12.0:
			_dropped.erase(id)
	var play := _table.play
	if play.seconds > _minutes * 60.0:
		_down.sort()
		var many := _down.size()
		print("%-16s %s a minute, %d in, %d out, %d coins inside (began with %d), %s, first %s" % [play.about().name, Money.say(play.money / _minutes), play.dropped, play.won, _table.machine.coins.size(), _start, _happened, _first_time])
		if many:
			print("  coming down takes %.2f s, %.2f, %.2f (a tenth, half, nine tenths)" % [_down[many / 10], _down[many / 2], _down[many * 9 / 10]])
		get_tree().quit()
