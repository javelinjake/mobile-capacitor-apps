extends Node3D
## A robot plays Penny Falls through the same rules and coins as the game, and prints how long it
## waited for each upgrade. Run it whenever a price or a coin changes.
## godot --headless --fixed-fps 60 --path . robot/play_through.tscn -- seed=1 real every=1.2

var _table: Table
var _random := RandomNumberGenerator.new()
var _bought_at := 0.0
var _next_drop := 0.0
var _lost := 0
var _big_falls := 0
## Seconds between taps. A person isn't a metronome, so each wait is up to half as long again.
var _every := 0.9


func _ready() -> void:
	_random.seed = 1
	for word in OS.get_cmdline_user_args():
		if word.begins_with("seed="):
			_random.seed = int(word.substr(5))
		if word.begins_with("every="):
			_every = float(word.substr(6))
	_table = Table.new(Play.new(_random), _random)
	add_child(_table)
	_table.lost.connect(func(_coin: Coin) -> void: _lost += 1)
	_table.big_fall_started.connect(func() -> void: _big_falls += 1)


func _physics_process(_delta: float) -> void:
	var play := _table.play
	if play.seconds >= _next_drop:
		_next_drop = play.seconds + _every * _random.randf_range(1.0, 1.5)
		_table.drop_at(_random.randf_range(-Tuning.DROP_REACH, Tuning.DROP_REACH))
	# It buys the cheapest as soon as it can, as most people do.
	var next: StringName = play.offers()[0].id
	if _table.buy(next):
		var upgrade := Upgrades.find(next)
		print("%5.1f min  waited %4.0f s  %-24s %8s  (%d in, %d won, %d lost, best %d, %d big falls, %d ducks)" % [
			play.seconds / 60.0, play.seconds - _bought_at, upgrade.name, Money.say(Upgrades.price(upgrade)),
			_table.machine.coins.size(), play.won, _lost, play.most_at_once, _big_falls, play.prizes.size()])
		_bought_at = play.seconds
	if play.is_broken() or play.seconds > 3000.0:
		get_tree().quit()
