class_name Camera
extends Node
## Slows everything down for the biggest fall there's been yet, and takes a picture of it.

signal took(picture: Texture2D, coins: int)
## Buttons and hints out of the way, for the one frame it takes.
signal posing(on: bool)

## How slow, and for how long in real seconds. It eases in and out over the last part of each end.
const SLOW := 0.28
const LASTS := 1.9
const EASES := 0.25
## How far into it the picture's taken, by when the coins are well over the edge.
const SNAPS_AT := 0.55
## The most one frame counts for.
const LONGEST_LOOK := 0.2

## The last picture: the machine's glass, and nothing over it.
var picture: Texture2D
var coins := 0
var machine := 0
## Something's over the machine, so nobody would see it slow down and it's no time for a picture.
var is_covered := false

var _table: Table
var _sounds: Sounds
var _stage: Stage
## Real seconds since it began, whatever speed the game's going.
var _age := 0.0
var _last_look := 0
var _is_going := false
var _snapped := false
var _flash := ColorRect.new()


func _init(table: Table, stage: Stage, sounds: Sounds) -> void:
	_table = table
	_stage = stage
	_sounds = sounds
	machine = table.play.machine
	var over := CanvasLayer.new()
	over.layer = 20
	_flash.set_anchors_preset(Control.PRESET_FULL_RECT)
	_flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flash.color = Color(1, 1, 1, 0)
	over.add_child(_flash)
	add_child(over)
	table.best_fall.connect(func(many: int) -> void:
		if not _is_going and not is_covered:
			coins = many
			_is_going = true
			_snapped = false
			_age = 0.0
			_last_look = Time.get_ticks_msec()
			sounds.once("slow", -7.0)
	)


func _exit_tree() -> void:
	Engine.time_scale = 1.0


func _process(delta: float) -> void:
	_flash.color.a = move_toward(_flash.color.a, 0.0, delta / maxf(Engine.time_scale, 0.1) * 2.6)
	if not _is_going:
		return
	coins = maxi(coins, _table.fall.within_a_second())
	# A phone that stops to think for a second mustn't miss the whole thing.
	_age += minf((Time.get_ticks_msec() - _last_look) / 1000.0, LONGEST_LOOK)
	_last_look = Time.get_ticks_msec()
	if _table.ending or not _table.can_process():
		_age = LASTS
	Engine.time_scale = lerpf(1.0, SLOW, smoothstep(0.0, EASES, _age) * (1.0 - smoothstep(LASTS - EASES * 2.0, LASTS, _age)))
	if not _snapped and not is_covered and _age > SNAPS_AT and _age < LASTS:
		_snapped = true
		_snap()
	if _age >= LASTS:
		_is_going = false
		Engine.time_scale = 1.0
		if _snapped and picture:
			took.emit(picture, coins)


func _snap() -> void:
	posing.emit(true)
	await RenderingServer.frame_post_draw
	posing.emit(false)
	_flash.color.a = 0.2 if _stage.show_of.calm else 0.6
	var whole := get_viewport().get_texture().get_image()
	if whole == null:
		return
	var dots := whole.get_width() / get_viewport().get_visible_rect().size.x
	var top := _stage.on_screen(_stage.head()).y
	var left := _stage.on_screen(_stage.lip - Vector3(5.4, 0, 0)).x
	var glass := Rect2(left, top, get_viewport().get_visible_rect().size.x - left * 2.0, _stage.on_screen(_stage.lip).y - top + 34.0)
	var part := Rect2i(Rect2(glass.position * dots, glass.size * dots)).intersection(Rect2i(Vector2i.ZERO, whole.get_size()))
	picture = ImageTexture.create_from_image(whole.get_region(part))
	_sounds.once("camera", -6.0)
