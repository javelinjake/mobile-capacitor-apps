class_name Flick
## How far your thumb sends one. Only speed matters: any direction goes over the fence.

## Slower than this, in points a second, and you just put it down. The screen's 390 points wide.
const PUT_DOWN := 260.0
## It's the last of the flick that counts, so holding one still for a while first doesn't slow it.
const LAST := 0.12
## Tap to throw goes this far every time. It can't reach the greenhouse.
const TAP := 24.0

const _LEAST := 4.0
const _REST := 46.0
const _EASE := 3250.0


## To make throws longer for everybody, make _EASE smaller.
static func reach(speed: float) -> float:
	return _LEAST + _REST * (1.0 - exp(-speed / _EASE))


## `trail` is where your thumb's been: the time in seconds and the place, oldest first. Gives its velocity as
## it let go.
static func velocity(trail: Array[Vector3], now: float, end: Vector2) -> Vector2:
	var from := Vector3(now, end.x, end.y)
	for i in range(trail.size() - 1, -1, -1):
		if now - trail[i].x > LAST:
			break
		from = trail[i]
	return (end - Vector2(from.y, from.z)) / maxf(now - from.x, 0.016)
