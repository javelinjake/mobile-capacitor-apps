class_name Thumb
extends RefCounted
## What the thumb's up to: holding on some earth, looking about through his eyes, or tapping to start and stop.

## Through his eyes, a drag looks about and holding still digs. This is how long it waits to see which.
const STILL := 0.16
const MOVED := 9.0

var settings: Settings
var hole: Hole
var _finger := -1
var _from := Vector2.ZERO
var _time := 0.0
var _looking := false


func _init(with: Settings) -> void:
	settings = with


func handle(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed and _finger == -1:
			_finger = event.index
			_start(event.position)
		elif not event.pressed and event.index == _finger:
			_finger = -1
			if not settings.on.tap:
				hole.release()
			_looking = false
	elif event is InputEventScreenDrag and event.index == _finger:
		_drag(event)


func _start(where: Vector2) -> void:
	_from = where
	_time = 0.0
	_looking = false
	if settings.on.tap and hole.holding and (hole.view.eyes or hole.thumb.distance_to(hole.view.on_face(where)) < 1.2):
		hole.release()
		_looking = true
		return
	if not hole.view.eyes:
		hole.press(where)


func _drag(event: InputEventScreenDrag) -> void:
	if not hole.view.eyes:
		hole.drag(event.position)
		return
	if event.position.distance_to(_from) > MOVED and _time < STILL:
		_looking = true
	hole.look_about(event.relative)


func hold(delta: float) -> void:
	if _finger == -1 or not hole.view.eyes:
		return
	_time += delta
	if _time >= STILL and not _looking and not hole.holding:
		hole.press(_from)


func let_go() -> void:
	_finger = -1
	_looking = false
	if hole:
		hole.release()
