class_name Dares
extends RefCounted
## Dad reckons you can't. He offers a dare, you take it or you don't, and if you do it he pays up in
## gold. Losing costs nothing but the look on his face.

enum State { QUIET, OFFERED, RUNNING }
enum Kind { WIN, AT_ONCE, HANDS_OFF, SIDE, PRIZE }

var state := State.QUIET
var kind := Kind.WIN
## How many it takes, how many so far, and how many seconds are left.
var target := 0
var done := 0
var left := 0.0
var seconds := 0.0
## -1 for the left-hand side, 1 for the right.
var side := 0

var _random: RandomNumberGenerator
var _next := 0.0
var _last := Kind.HANDS_OFF


func _init(random: RandomNumberGenerator) -> void:
	_random = random
	_wait()


func _wait() -> void:
	state = State.QUIET
	_next = _random.randf_range(Config.DARE_EVERY.x, Config.DARE_EVERY.y)


## `coins_a_second` is how fast they've been coming lately, which sets how hard the dare is.
## `prize_about` says whether there's a prize in the machine to go for. It's only asked when it matters.
## Says &"offered", &"dropped" (nobody answered), &"won" or &"lost" on the step it happens.
func tick(delta: float, allowed: bool, coins_a_second: float, prize_about: Callable) -> StringName:
	match state:
		State.QUIET:
			_next -= delta if allowed else 0.0
			if _next <= 0.0:
				_think_of_one(coins_a_second, prize_about.call())
				return &"offered"
		State.OFFERED:
			left -= delta
			if left <= 0.0:
				_wait()
				return &"dropped"
		State.RUNNING:
			left -= delta
			if done >= target and kind != Kind.HANDS_OFF:
				_wait()
				return &"won"
			if left <= 0.0:
				var kept_off := kind == Kind.HANDS_OFF and done == 0
				_wait()
				return &"won" if kept_off else &"lost"
			if kind == Kind.HANDS_OFF and done > 0:
				_wait()
				return &"lost"
	return &""


func _think_of_one(coins_a_second: float, prize_about: bool) -> void:
	var choices: Array[Kind] = [Kind.WIN, Kind.AT_ONCE, Kind.HANDS_OFF, Kind.SIDE]
	if prize_about:
		choices.append(Kind.PRIZE)
	choices.erase(_last)
	kind = choices[_random.randi_range(0, choices.size() - 1)]
	_last = kind
	done = 0
	side = -1 if _random.randf() < 0.5 else 1
	match kind:
		Kind.WIN:
			seconds = 20.0
			target = maxi(roundi(coins_a_second * seconds * 1.1), 8)
		Kind.AT_ONCE:
			seconds = 30.0
			target = clampi(roundi(coins_a_second * 2.2), 5, 24)
		Kind.HANDS_OFF:
			seconds = 10.0
			target = 1
		Kind.SIDE:
			seconds = 15.0
			target = 12
		Kind.PRIZE:
			seconds = 45.0
			target = 1
	state = State.OFFERED
	left = Config.DARE_WAITS


## Taken on. True if there was one to take.
func accept() -> bool:
	if state != State.OFFERED:
		return false
	state = State.RUNNING
	left = seconds
	return true


func refuse() -> void:
	if state == State.OFFERED:
		_wait()


## A coin went over the front, with this many in the last second counting it.
func coin_won(within_a_second: int, prize: bool) -> void:
	if state != State.RUNNING:
		return
	if kind == Kind.WIN:
		done += 1
	elif kind == Kind.AT_ONCE:
		done = maxi(done, within_a_second)
	elif kind == Kind.PRIZE and prize:
		done += 1


## The player dropped one `x` coin widths from the middle.
func coin_dropped(x: float) -> void:
	if state != State.RUNNING:
		return
	if kind == Kind.HANDS_OFF or kind == Kind.SIDE and x * side > 2.0:
		done += 1


## What Dad says. `prize` is what this machine calls its prizes.
func words(prize: String) -> String:
	match kind:
		Kind.WIN:
			return "win %d in %d seconds" % [target, seconds]
		Kind.AT_ONCE:
			return "get %d to fall at once" % target
		Kind.HANDS_OFF:
			return "leave it alone for %d seconds" % seconds
		Kind.SIDE:
			return "drop %d down the %s side" % [target, "left" if side < 0 else "right"]
	return "get %s off the shelf" % prize


## For playtests: next time it's asked, there's a dare.
func hurry() -> void:
	_next = 0.0
