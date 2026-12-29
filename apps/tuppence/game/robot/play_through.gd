extends Node3D
## A robot plays one machine to the end through the same rules and coins as the game, and prints how long
## it waited for each upgrade. Run it whenever a price or a coin changes.
## godot --headless --fixed-fps 60 --path . robot/play_through.tscn -- machine=1 seed=1 every=1.2
## Add `plain` to leave the party piece, the gull, the dares and the glass alone.

var _table: Table
var _random := RandomNumberGenerator.new()
var _thumb: Thumb
var _bought_at := 0.0
var _count := {"lost": 0, "falls": 0, "party": 0, "gulls": 0, "won": 0, "dares": 0, "alarms": 0}


func _ready() -> void:
	_random.seed = 1
	var machine := 0
	var every := 1.2
	var plain := false
	for word in OS.get_cmdline_user_args():
		if word.begins_with("seed="):
			_random.seed = int(word.substr(5))
		if word.begins_with("every="):
			every = float(word.substr(6))
		if word.begins_with("machine="):
			machine = int(word.substr(8)) - 1
		plain = plain or word == "plain"
	var play := Play.new(_random)
	play.start_machine(machine)
	for prize in machine * Prizes.EACH:
		if prize % Prizes.EACH:
			play.collect(prize)
	_table = Table.new(play, _random)
	add_child(_table)
	_thumb = Thumb.new(_table, _random)
	_thumb.every = every
	_thumb.only_coins = plain
	_table.lost.connect(func(_coin: Coin) -> void: _count.lost += 1)
	_table.big_fall_started.connect(func() -> void: _count.falls += 1)
	_table.extras.party_started.connect(func() -> void: _count.party += 1)
	_table.extras.gull_came.connect(func() -> void: _count.gulls += 1)
	_table.extras.alarm.connect(func() -> void: _count.alarms += 1)
	_table.extras.dare.connect(func(what: StringName) -> void:
		_count.dares += 1 if what == &"won" or what == &"lost" else 0
		_count.won += 1 if what == &"won" else 0
	)


func _physics_process(_delta: float) -> void:
	var play := _table.play
	_thumb.play()
	# It buys the cheapest as soon as it can, as most people do.
	var next: StringName = play.offers()[0].id
	if _table.buy(next):
		var upgrade := Machines.find(play.machine, next)
		print("%5.1f min  waited %4.0f s  %-26s %11s  (%d in, %d won, %d lost, best %d, %d big falls, %d prizes)" % [
			play.seconds / 60.0, play.seconds - _bought_at, upgrade.name, Money.say(upgrade.cost),
			_table.machine.coins.size(), play.won, _count.lost, play.most_at_once, _count.falls, play.prizes.size()])
		_bought_at = play.seconds
	if play.is_broken() or play.seconds > 9000.0:
		print("%s: %.1f min. %d party pieces, %d gulls, %d of %d dares won, %d alarms" % [play.about().name, play.seconds / 60.0, _count.party, _count.gulls, _count.won, _count.dares, _count.alarms])
		get_tree().quit()
