class_name Hand
extends Node3D
## Picking them up and throwing them. It follows one finger: presses, how fast it's going when it lets go, and
## the slug that's in it.

## A little up the screen from your thumb, so you can see what you've got.
const UP := 0.42
const POINTS_PER_MM := 5.74
## Enough pictures for the whole of a flick, on a phone that draws 240 a second.
const MOST_TRAIL := 48

var main: Main
var held: Slug

var _trail: Array[Vector3] = []
var _spot := Vector2.ZERO
var _start := Vector2.ZERO
var _point := Vector2.ZERO
var _loop: MeshInstance3D
## Tapped, not dragged: it stays in the air until you tap somewhere else.
var _waiting := false
var _picture := -1
var _time := 0.0
## When your thumb landed. The trail's timed from here, because a place and a time kept together lose the
## small part of a big number.
var _began := 0.0


func _ready() -> void:
	var hoop := TorusMesh.new()
	hoop.inner_radius = 0.42
	hoop.outer_radius = 0.48
	hoop.rings = 36
	hoop.ring_segments = 4
	_loop = Models.piece(hoop, Crawler.plain(Color(Ui.LIME, 0.9)), false)
	_loop.scale.y = 0.2
	_loop.visible = false
	add_child(_loop)


## The same all through one picture, because that's as well as anybody knows when your thumb moved.
func _now() -> float:
	if Engine.get_process_frames() != _picture:
		_picture = Engine.get_process_frames()
		_time = Time.get_ticks_usec() / 1000000.0
	return _time


func press(spot: Vector2, point: Vector2) -> void:
	_spot = spot
	_start = point
	_point = point
	_began = _now()
	_trail.assign([Vector3(0.0, point.x, point.y)])
	if held and _waiting:
		if spot.distance_to(held.at) < 0.55:
			drop()
		else:
			_throw((spot - held.at).normalized(), 0.0, Flick.TAP)
		return
	var slug := main.night.slug_at(spot)
	if not slug:
		return
	if not main.night.pick_up(slug):
		Buzz.no()
		main.refused()
		return
	held = slug
	_waiting = main.settings.tap_to_throw
	main.stage.crowd.of(slug).held = true
	main.sounds.play("pluck", -5.0, randf_range(0.92, 1.1) / sqrt(slug.big))
	Buzz.pluck()


func drag(spot: Vector2, point: Vector2) -> void:
	_spot = spot
	_point = point
	# With tap to throw on, you can still drag one if that's what your thumb does.
	if _waiting and point.distance_to(_start) > 26.0:
		_waiting = false


## Where your thumb is at this picture, moving or not.
func _keep_track() -> void:
	var now := Vector3(_now() - _began, _point.x, _point.y)
	if is_equal_approx(_trail[-1].x, now.x):
		_trail[-1] = now
	else:
		_trail.append(now)
	if _trail.size() > MOST_TRAIL:
		_trail.pop_front()


func let_go(spot: Vector2, point: Vector2) -> void:
	if not held or _waiting:
		return
	var velocity := Flick.velocity(_trail, _now() - _began, point) * _thumb()
	var speed := velocity.length()
	if speed < Flick.PUT_DOWN:
		_spot = spot
		drop()
		return
	_throw(velocity.normalized(), speed, Flick.reach(speed))


## Points are smaller on a tablet, so the same flick crosses fewer of them. This evens it up.
static func _thumb() -> float:
	var dots := DisplayServer.screen_get_dpi()
	var window := DisplayServer.window_get_size()
	if dots < 100 or window.x < 1 or not OS.has_feature("mobile"):
		return 1.0
	var wide_mm := window.x / float(dots) * 25.4
	var points := (Engine.get_main_loop() as SceneTree).root.get_visible_rect().size.x
	return clampf(POINTS_PER_MM / (points / wide_mm), 0.8, 1.8)


func _throw(dir: Vector2, speed: float, metres: float) -> void:
	var slug := held
	held = null
	_waiting = false
	if slug not in main.night.slugs:
		return
	main.thrown(slug, dir, speed, metres)


## Puts it back down where your finger is.
func drop() -> void:
	if held and main.night and held in main.night.slugs:
		main.stage.crowd.of(held).held = false
		main.night.put_down(held, held.at)
		main.sounds.play("tap", -10.0, 0.7)
	held = null
	_waiting = false


## Night's over, or you've gone in. Whatever you were holding gets away.
func empty() -> void:
	held = null
	_waiting = false
	_loop.visible = false


func _process(delta: float) -> void:
	if held:
		_keep_track()
	if held and main.night and held not in main.night.slugs:
		held = null
	_loop.visible = held != null
	if not held:
		return
	if not _waiting:
		var to := _spot + Vector2(0.0, -UP)
		held.at = held.at.lerp(to, 1.0 - exp(-delta * 26.0))
		held.before = held.at
		held.dir = held.dir.lerp(Vector2.UP, delta * 4.0).normalized()
	_loop.position = Vector3(held.at.x, Crawler.HELD_AT + 0.1, held.at.y)
	_loop.scale = Vector3(1.25, 0.2, 1.25) * (1.0 + 0.05 * sin(_now() * 7.0)) * (0.7 + 0.3 * held.big)
