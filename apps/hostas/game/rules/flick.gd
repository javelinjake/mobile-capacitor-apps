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
const _QUICKEST := 0.04
## Two times closer than this are the same picture, and two places closer than this are the same place.
const _SAME := 0.002
const _STILL := 3.0


## To make throws longer for everybody, make _EASE smaller.
static func reach(speed: float) -> float:
	return _LEAST + _REST * (1.0 - exp(-speed / _EASE))


## How fast your thumb was going as it let go. `trail` is where it was at every picture since you picked one
## up: the time in seconds and the place, oldest first.
##
## A phone only says where your thumb is once a picture. If it stutters, the whole flick can happen inside one
## long picture, and nobody can say when. So a flick's never taken to be slower than `LAST` just because the
## picture was.
static func velocity(trail: Array[Vector3], now: float, end: Vector2) -> Vector2:
	var at := trail.size() - 1
	while at > 0 and now - trail[at].x < LAST - _SAME:
		at -= 1
	# Holding it still first doesn't count.
	while at < trail.size() - 1 and _place(trail[at]).distance_to(_place(trail[at + 1])) < _STILL:
		at += 1
	var began := trail[at].x
	var next := trail[at + 1].x if at < trail.size() - 1 else now
	var took := now - began - maxf(0.0, next - began - LAST)
	if took < _SAME:
		took = LAST
	return (end - _place(trail[at])) / maxf(took, _QUICKEST)


static func _place(one: Vector3) -> Vector2:
	return Vector2(one.y, one.z)
