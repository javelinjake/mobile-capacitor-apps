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
## Nobody flicks quicker than this, so a wobble as you let go isn't one.
const _LEAST_TIME := 0.06
## Two times closer than this are the same picture.
const _SAME := 0.002


## To make throws longer for everybody, make _EASE smaller.
static func reach(speed: float) -> float:
	return _LEAST + _REST * (1.0 - exp(-speed / _EASE))


## `trail` is where your thumb's been: the time in seconds and the place, oldest first. Gives its velocity as
## it let go.
##
## A phone only says where your thumb is once a picture, so everything in one picture has the same time on it.
## `gap` is how long the last picture took, or the one before if that was longer. It matters when the phone
## stutters, because then the whole flick can happen inside one, and all there is to go on is where your thumb
## was before it.
static func velocity(trail: Array[Vector3], now: float, end: Vector2, gap := 0.0) -> Vector2:
	var from := Vector3(now, end.x, end.y)
	var earlier := false
	for i in range(trail.size() - 1, -1, -1):
		var ago := now - trail[i].x
		if ago > LAST and earlier:
			break
		# Going back through everything in one picture, it's the last of them that has the right time.
		if ago > _SAME and trail[i].x < from.x - _SAME:
			from = trail[i]
			earlier = true
			if ago > LAST:
				return _moved(from, end) / maxf(gap, _LEAST_TIME)
	if not earlier and trail:
		return _moved(trail[0], end) / maxf(gap, _LEAST_TIME)
	return _moved(from, end) / maxf(now - from.x, 0.016)


static func _moved(from: Vector3, end: Vector2) -> Vector2:
	return end - Vector2(from.y, from.z)
