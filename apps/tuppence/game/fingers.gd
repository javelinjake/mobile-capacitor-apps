class_name Fingers
extends Node
## Every finger on the glass: taps that drop a coin, holding on to keep dropping, sliding to steer, and
## shooing the gull. Every finger counts, so two thumbs can drop at once.

## `spot` is where on the screen.
signal tapped(spot: Vector2)
signal gull_tapped

## How near a finger has to be to the gull, in the game's units.
const GULL_WIDE := 92.0
## How far a finger slides to steer as hard as it can, and how far before it counts as sliding at all.
const FULL_SLIDE := 100.0
const SLIDES_AT := 16.0
const FIRST_WAIT := 0.45

## Set by the game: whether taps do anything just now.
var listening := false
var settings: Settings

var _stage: Stage
var _table: Table
## Where each finger is now, and where it went down.
var _holding := {}
var _from := {}
var _wait := 0.0


func _init(stage: Stage, table: Table, new_settings: Settings) -> void:
	_stage = stage
	_table = table
	settings = new_settings


func let_go() -> void:
	_holding.clear()
	_from.clear()


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventScreenTouch and not event.pressed:
		_holding.erase(event.index)
		_from.erase(event.index)
	if not listening:
		return
	if event is InputEventScreenTouch and event.pressed:
		if _is_on_gull(event.position):
			gull_tapped.emit()
		elif _stage.is_over_glass(event.position):
			_holding[event.index] = event.position
			_from[event.index] = event.position
			_wait = FIRST_WAIT
			tapped.emit(event.position)
	elif event is InputEventScreenDrag and _holding.has(event.index):
		_holding[event.index] = event.position


func _is_on_gull(tap: Vector2) -> bool:
	return _stage.gull.is_standing() and tap.distance_to(_stage.on_screen(_stage.gull.position)) < GULL_WIDE


func _process(delta: float) -> void:
	if _table.way is Floating:
		(_table.way as Floating).steering = _steering()
	if not settings.hold_to_drop or _holding.is_empty() or not listening:
		return
	_wait -= delta
	if _wait <= 0.0:
		_wait += 1.0 / Config.HOLD_RATE
		for finger: int in _holding:
			if _table.play.ready >= 1.0:
				tapped.emit(_holding[finger])


## A sliding finger steers; with none, it's the way the phone's tilted.
func _steering() -> float:
	var most := 0.0
	for finger: int in _holding:
		var slid: float = _holding[finger].x - _from[finger].x
		if absf(slid) > SLIDES_AT and absf(slid) > absf(most):
			most = slid
	return clampf(most / FULL_SLIDE, -1.0, 1.0) if most else clampf(_stage.eye.tilted.x * 1.3, -1.0, 1.0)
