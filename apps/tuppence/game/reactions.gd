class_name Reactions
extends RefCounted
## What you see, hear and feel when something happens in the machine. The machine and the rules say what
## happened; this makes a fuss about it.

const PARTY_SOUNDS: Array[String] = ["tide", "lights", "", "meteor", "bag"]

var _table: Table
var _stage: Stage
var _hud: Hud
var _sounds: Sounds
var _haptics: Haptics
var _random: RandomNumberGenerator


func _init(table: Table, stage: Stage, hud: Hud, sounds: Sounds, haptics: Haptics, random: RandomNumberGenerator) -> void:
	_table = table
	_stage = stage
	_hud = hud
	_sounds = sounds
	_haptics = haptics
	_random = random
	table.machine.coin_landed.connect(sounds.knock)
	table.dropped.connect(func(_coin: Coin, by_dad: bool) -> void:
		if by_dad:
			sounds.once("slot", -17.0, 0.9)
	)
	table.pulled.connect(func() -> void:
		sounds.once("magnet", -9.0)
		haptics.pull()
		stage.pull()
	)
	table.prize_arrived.connect(func(coin: Coin) -> void:
		sounds.once(Sounds.of_prize(coin), -11.0, 1.15)
		say_at(coin.now.origin, Prizes.find(coin.prize).name)
	)
	table.big_fall_started.connect(_big_fall)
	table.big_fall_ended.connect(_big_fall_over)
	_join_extras(table.extras)


func say_at(place: Vector3, words: String, big := 24) -> void:
	_hud.pops.say(_stage.on_screen(place) + Vector2(0, -30), words, big)


func _shake(hard: float) -> void:
	_stage.eye.shake = maxf(_stage.eye.shake, hard)


func _big_fall() -> void:
	if _table.ending:
		return
	_sounds.once("big_fall", -6.0)
	_haptics.big_fall()
	_shake(0.75)
	_stage.bulbs.mood = Bulbs.Mood.WINNING
	# About one big fall in three brings something out with it.
	_hud.pops.also = " and " + LostProperty.pick(_random) if _random.randf() < 0.34 else ""


func _big_fall_over(coins: int, pence: float) -> void:
	if _table.ending:
		return
	_hud.pops.big_fall_over(coins, pence)
	_stage.bulbs.mood = _resting()


func _resting() -> Bulbs.Mood:
	return Bulbs.Mood.PARTY if _table.play.doubled > 0.0 else Bulbs.Mood.IDLE


func _join_extras(extras: Extras) -> void:
	extras.party_started.connect(_party)
	extras.party_moment.connect(_party_moment)
	extras.banged.connect(func() -> void:
		_sounds.once("bang", -4.0, randf_range(0.94, 1.05))
		_haptics.bang()
		_shake(0.7)
	)
	extras.alarm.connect(func() -> void:
		_sounds.once("bang", -4.0)
		_sounds.once("alarm", -9.0)
		_haptics.big_fall()
		_shake(0.8)
		_stage.bulbs.mood = Bulbs.Mood.FAILING
		_hud.pops.shout("IT’S SULKING", "Give it a minute. You’d be upset.")
	)
	extras.sulk_over.connect(func() -> void:
		_stage.bulbs.mood = _resting()
		_sounds.once("buy", -12.0)
	)
	extras.gull_came.connect(func() -> void:
		_stage.gull.come(extras.gull_place())
		_sounds.once("gull", -9.0)
		_hud.pops.shout("", "That’s not your gull. Tap it.")
	)
	extras.gull_left.connect(func(shooed: bool) -> void:
		_stage.gull.go(shooed)
		_sounds.once("flap", -7.0 if shooed else -15.0)
		if shooed:
			_haptics.buy()
			_stage.show_of.feathers(extras.gull_place() + Vector3(0, 0.7, 0))
			say_at(extras.gull_place() + Vector3(0, 1.2, 0), "Oi!", 40)
	)
	extras.dare.connect(func(what: StringName) -> void:
		match what:
			&"offered":
				_sounds.once("dare", -12.0)
			&"won":
				_hud.dare.say_verdict(true)
				_sounds.once("new_prize", -7.0)
				_haptics.big_fall()
				_hud.pops.shout("DAD PAYS UP", "In gold. He’s gone very quiet.")
			&"lost":
				_hud.dare.say_verdict(false)
				_sounds.once("dare_lost", -10.0)
	)


func _party() -> void:
	var party: Dictionary = _table.play.about().party
	_hud.pops.shout(String(party.name).to_upper(), party.line)
	var sound := PARTY_SOUNDS[_table.play.machine]
	if sound:
		_sounds.once(sound, -4.0)
	_haptics.big_fall()
	if _table.extras.party() == Extras.Party.LIGHTS:
		_stage.bulbs.mood = Bulbs.Mood.PARTY
	elif _table.extras.party() == Extras.Party.TIDE:
		_shake(0.5)


func _party_moment(what: StringName, _at: Vector3) -> void:
	if what == &"cannon":
		_sounds.once("cannon", -5.0, randf_range(0.92, 1.08))
		_haptics.bang()
		_shake(0.55)
	elif what == &"meteor":
		_haptics.big_fall()
		_shake(1.0)


## Double pay has just run out, so the lights go back to normal.
func calm_down() -> void:
	if _stage.bulbs.mood == Bulbs.Mood.PARTY and _table.play.doubled <= 0.0 and not _table.ending:
		_stage.bulbs.mood = Bulbs.Mood.IDLE


## A coin has gone over the front while the machine is still going.
func coin_won(coin: Coin, first: bool) -> void:
	var at := _stage.on_screen(coin.now.origin)
	_sounds.win(coin)
	_hud.pops.coin_won(at, coin.paid, coin.kind)
	if _table.fall.big:
		_hud.pops.big_fall(_table.fall.coins, _table.fall.pence)
	else:
		_haptics.win()
	if first:
		_hud.pops.prize_won(at, "New! +1% for good")
		_sounds.once("new_prize", -5.0)
	elif coin.kind == Tuning.Kind.PRIZE:
		_hud.pops.prize_won(at, "+" + Money.say(coin.paid))
