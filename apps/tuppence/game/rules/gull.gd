class_name Gull
extends RefCounted
## The seagull gets in now and then, stands on the coins with one in its beak, and won't leave. Shoo it
## and it drops what it's got. Leave it and it goes by itself, and nothing's lost.

enum Doing { AWAY, HERE }

var doing := Doing.AWAY
## Which way across the machine it stands, in coin widths, and how long it's been there.
var x := 0.0
var here_for := 0.0

var _random: RandomNumberGenerator
var _next := 0.0


func _init(random: RandomNumberGenerator) -> void:
	_random = random
	_wait()


func _wait() -> void:
	doing = Doing.AWAY
	_next = _random.randf_range(Config.GULL_EVERY.x, Config.GULL_EVERY.y)


## Says whether it has just turned up, or just got bored. Neither happens until it's allowed in.
func tick(delta: float, allowed: bool) -> StringName:
	if doing == Doing.HERE:
		here_for += delta
		if here_for >= Config.GULL_STAYS:
			_wait()
			return &"bored"
	elif allowed:
		_next -= delta
		if _next <= 0.0:
			doing = Doing.HERE
			here_for = 0.0
			x = _random.randf_range(-3.2, 3.2)
			return &"came"
	return &""


## True if there was a gull to shoo.
func shoo() -> bool:
	if doing != Doing.HERE:
		return false
	_wait()
	return true


## For playtests: next time it's asked, it comes.
func hurry() -> void:
	_next = 0.0
