class_name FallCounter
extends RefCounted
## Spots a big fall: a lot of coins over the front within a second. Once one starts it is followed to
## the end, so the total on screen climbs instead of flickering.

var big := false
## Coins and pence in this fall so far.
var coins := 0
var pence := 0.0

## What came down in the last second, as [when, pence] pairs, oldest first.
var _recent: Array[Vector2] = []


func add(now: float, worth: float) -> void:
	_recent.append(Vector2(now, worth))
	if big:
		coins += 1
		pence += worth
	elif _recent.size() >= Config.BIG_FALL:
		big = true
		coins = _recent.size()
		pence = 0.0
		for one in _recent:
			pence += one.y


## Call every step. A fall is over when it's down to a trickle.
func tick(now: float) -> void:
	while _recent and _recent[0].x < now - Config.BIG_FALL_WITHIN:
		_recent.pop_front()
	if big and _recent.size() < 4:
		big = false


## How many have come down in the last second.
func within_a_second() -> int:
	return _recent.size()
