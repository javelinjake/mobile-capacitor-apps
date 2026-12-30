class_name Takings
extends RefCounted
## What's come in lately, a second at a time: enough for "a minute" on screen and for Dad to know the
## usual rate when he's minding the machine.

const KEEPS := 300
const MINUTE := 60

var _each := PackedFloat64Array()
var _second := 0
## How many whole seconds this has been watching, up to all it keeps.
var _watched := 0
## The usual rate from before the game was last closed, until there's enough to go on.
var _before := 0.0


func _init(now := 0.0, usual_before := 0.0) -> void:
	_each.resize(KEEPS)
	_second = int(now)
	_before = usual_before


func tick(now: float) -> void:
	while _second < int(now):
		_second += 1
		_watched = mini(_watched + 1, KEEPS - 1)
		_each[_second % KEEPS] = 0.0


func add(pence: float) -> void:
	_each[_second % KEEPS] += pence


## Pence earned over the last minute.
func a_minute() -> float:
	return _over(MINUTE)


## Pence a second over the last five minutes.
func usual() -> float:
	if _watched < MINUTE:
		return maxf(_before, _over(MINUTE) / MINUTE)
	return _over(_watched) / _watched


func _over(seconds: int) -> float:
	var sum := 0.0
	for i in seconds:
		sum += _each[posmod(_second - i, KEEPS)]
	return sum
