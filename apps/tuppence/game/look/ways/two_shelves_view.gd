class_name TwoShelvesView
extends WayView
## The Big Tuppence: whichever side of the frame is lit is the side to drop on.

var _way: TwoShelves
var _shown := Vector2.ZERO


func _init(way: TwoShelves) -> void:
	_way = way


func _process(delta: float) -> void:
	for side in 2:
		_shown[side] = move_toward(_shown[side], 1.0 if _way.is_moment(side) else 0.0, delta * 9.0)
	stage.bulbs.sides = _shown
