class_name Floating
extends Way
## Space Race. There are no pins and hardly any gravity, so a coin takes its time, and you steer whatever's
## in the air by tilting the phone or sliding a finger. Some stars are drifting about. A coin that catches
## one is worth five.

class Star:
	## The middle of the loop it drifts round, where it is now, and seconds until it's back if it's been caught.
	var home: Vector2
	var at: Vector2
	var turn := 0.0
	var away := 0.0

## The highest and lowest a star goes, and how near a coin has to come.
const HIGH := 6.5
const LOW := 4.3
const REACH := 0.9

var stars: Array[Star] = []
## Which way the player is steering, from -1 to 1. The game sets it.
var steering := 0.0
var _clock := 0.0


func prepare(machine: CoinMachine) -> void:
	machine.has_pins = false
	machine.fall_pull = Config.SPACE_PULL
	for i in Config.STARS:
		_add_star()


func _add_star() -> void:
	var star := Star.new()
	star.turn = random.randf() * TAU
	stars.append(star)
	_send(star)


func _send(star: Star) -> void:
	# Spread out, so there's always one worth going for on either side.
	var i := stars.find(star)
	var share := Tuning.WIDTH * 0.84 / stars.size()
	star.home = Vector2((i + random.randf_range(0.2, 0.8)) * share - Tuning.WIDTH * 0.42, random.randf_range(LOW + 0.4, HIGH - 0.4))
	star.at = star.home


func tick(delta: float) -> void:
	_clock = fmod(_clock + delta, 1000.0)
	table.machine.steer = steering * Config.SPACE_STEER
	if stars.size() < int(trick(Config.STARS)):
		_add_star()
	for star in stars:
		if star.away > 0.0:
			star.away = maxf(star.away - delta, 0.0)
			if star.away <= 0.0:
				_send(star)
			continue
		star.at = star.home + Vector2(sin(_clock * 0.7 + star.turn) * 0.9, sin(_clock * 1.1 + star.turn * 2.0) * 0.35)
		for coin in table.machine.coins:
			if not coin.landed and not coin.done and Vector2(coin.now.origin.x, coin.now.origin.y).distance_to(star.at) < REACH:
				_catch(coin, star)
				break


func _catch(coin: Coin, star: Star) -> void:
	coin.done = true
	coin.worth *= pays(Config.STAR_PAYS)
	if coin.kind == Tuning.Kind.TUPPENCE:
		coin.kind = Tuning.Kind.TENPENCE
	star.away = Config.STAR_BACK_IN
	happened.emit(&"star", Vector3(star.at.x, star.at.y, Tuning.DROP_Z))


func stop() -> void:
	table.machine.steer = 0.0
