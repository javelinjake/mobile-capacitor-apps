class_name Stall
extends Node3D
## A side stall on the way to the next machine: a minute of something else. This is what they share: the
## painted backdrop, the sheets before and after, the score at the top, and what a good go is worth. It costs
## nothing, you can walk past, and doing badly doesn't lose you anything.

enum Part { ASKING, GOING, OVER }

## The most a go is worth, in shares of what the next machine's first upgrade costs.
const MOST_PRIZE := 3.0

var part := Part.ASKING
var score := 0

var _play := Play.new(RandomNumberGenerator.new())
var _settings := Settings.new()
var _sounds: Sounds
var _haptics: Haptics
var _eye := Camera3D.new()
var _view: Dictionary
var _over := CanvasLayer.new()
var _bar: StallBar
var _pops: Pops
var _before: Sheet
var _after: StallResult
var _paints: Array[ShaderMaterial] = []


## What each stall says about itself: its picture, what `best` is kept under, what it counts, what to do, and
## how many is a really good go.
func about() -> Dictionary:
	return {}


## Starts it moving.
func begin() -> void:
	pass


func touched(_spot: Vector2, _finger: int, _down: bool) -> void:
	pass


func slid(_spot: Vector2, _finger: int) -> void:
	pass


## What to show at the top right: time left, or goes left.
func left() -> String:
	return ""


func _ready() -> void:
	var save := Store.read()
	if save.get("settings") is Dictionary:
		_settings.from_save(save.settings)
	if save.get("play") is Dictionary:
		SaveGame.open(_play, save.play)
	Style.wear(_play.machine)
	_sounds = Sounds.new(_settings)
	_haptics = Haptics.new(_settings)
	add_child(_sounds)
	_paint_backdrop()
	# Made here, once it's known whose colours to wear.
	_bar = StallBar.new()
	_pops = Pops.new()
	_before = Sheet.new()
	_after = StallResult.new()
	_build_sheets()
	_over.layer = 5
	add_child(_over)
	for piece: Control in [_bar, _pops, _before, _after]:
		_over.add_child(piece)
	_pops.set_anchors_preset(Control.PRESET_FULL_RECT)
	_bar.visible = false
	_after.done.connect(_go_on)
	_after.again.connect(func() -> void: Route.go(self, scene_file_path))
	_before.rise()


func _build_sheets() -> void:
	var facts := about()
	_before.stack.add_child(Style.gap(2))
	_before.stack.add_child(Style.label(String(facts.name).to_upper(), Style.bungee, 38))
	_before.stack.add_child(Style.label(facts.how, Style.plain, 24, Style.INK, true))
	var go := Style.button(facts.get("go", "HAVE A GO"))
	go.pressed.connect(func() -> void:
		if part == Part.ASKING:
			part = Part.GOING
			_before.leave()
			_bar.visible = true
			_sounds.once("buy", -8.0)
			begin()
	)
	_before.stack.add_child(go)
	var past := Style.link("Walk past" if Route.next_door else "Back to the arcade")
	past.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	past.pressed.connect(_go_on)
	_before.stack.add_child(past)


## The picture fills the back of the view, and whatever moves is drawn live in front of it.
func _paint_backdrop() -> void:
	var facts: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://art/stalls/stalls.json"))
	_view = facts.views[about().view]
	var target := Vector3(_view.target[0], _view.target[1], _view.target[2])
	var tilt := deg_to_rad(_view.pitch)
	_eye.transform = Transform3D(Basis.IDENTITY, target + Vector3(0, sin(tilt), cos(tilt)) * float(_view.distance)).looking_at(target)
	_eye.keep_aspect = Camera3D.KEEP_WIDTH
	_eye.fov = _view.wide
	_eye.near = 1.0
	_eye.far = 90.0
	add_child(_eye)
	_view.tall = facts.tall
	_hang_picture(80.0, 0.0)


## The picture again, `far` away, from `top` of the way down it. A piece hung nearer hides what's behind it.
func _hang_picture(far: float, top: float) -> void:
	var wide := 2.0 * far * tan(deg_to_rad(float(_view.wide)) / 2.0)
	var card := QuadMesh.new()
	card.size = Vector2(wide, wide * float(_view.tall) * (1.0 - top))
	var paper := StandardMaterial3D.new()
	paper.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	paper.albedo_texture = load("res://art/stalls/%s.png" % about().view)
	paper.uv1_scale.y = 1.0 - top
	paper.uv1_offset.y = top
	var hung := MeshInstance3D.new()
	hung.mesh = card
	hung.material_override = paper
	hung.position = Vector3(0, -wide * float(_view.tall) * top / 2.0, -far)
	_eye.add_child(hung)


func _paint(colours: Array[Color], glow := 0.0) -> ShaderMaterial:
	var made := CoinView.prize_paint(colours)
	made.set_shader_parameter("in_machine", false)
	made.set_shader_parameter("shine", Looks.art(0, "shine.png"))
	made.set_shader_parameter("glow", glow)
	_paints.append(made)
	return made


func _solid(shape: String, paint: ShaderMaterial, size := 1.0) -> MeshInstance3D:
	var made := MeshInstance3D.new()
	made.mesh = Shapes.mesh(shape)
	made.material_override = paint
	made.scale = Vector3.ONE * size
	return made


## Where a finger is, on a flat plane facing `facing` through `through`.
func _under_finger(spot: Vector2, through: Vector3, facing: Vector3) -> Vector3:
	var from := _eye.project_ray_origin(spot)
	var way := _eye.project_ray_normal(spot)
	return from + way * ((through - from).dot(facing) / way.dot(facing))


func _add_score(many: int, at: Vector3, words := "") -> void:
	score += many
	_pops.prize_won(_eye.unproject_position(at), words if words else "+%d" % many)


func _process(delta: float) -> void:
	_sounds.tick(delta, 0.0, false)
	_bar.lay_out("%d %s" % [score, about().one if score == 1 else about().many], left())


func _unhandled_input(event: InputEvent) -> void:
	if part != Part.GOING:
		return
	if event is InputEventScreenTouch:
		touched(event.position, event.index, event.pressed)
	elif event is InputEventScreenDrag:
		slid(event.position, event.index)


## That's your lot. Says how it went, and pays up if you're on your way next door.
func finish() -> void:
	if part != Part.GOING:
		return
	part = Part.OVER
	_sounds.once("whistle", -9.0)
	_haptics.big_fall()
	var facts := about()
	var best := int(_play.stalls.get(facts.best, 0.0))
	_play.stalls[facts.best] = float(maxi(best, score))
	var prize := head_start(score, float(facts.good), _play.machine + 1) if Route.next_door else 0.0
	if Route.next_door and _play.go_next_door():
		_play.take(prize)
	_save()
	await get_tree().create_timer(1.1).timeout
	_sounds.once("tada", -8.0)
	_after.show_go(facts, score, best, prize, _play.machine)


## What a go is worth on the next machine: enough for its first upgrade or two, for a good one.
static func head_start(got: int, good: float, machine: int) -> float:
	var first := float(Machines.ALL[machine].upgrades[0].cost)
	return roundf(first * clampf(got / good, 0.0, 1.0) * MOST_PRIZE)


func _save() -> void:
	Store.write({"play": SaveGame.from(_play, Time.get_unix_time_from_system()), "settings": _settings.to_save()})


## On to the next machine, or back to wherever this was picked from.
func _go_on() -> void:
	if Route.next_door:
		Route.next_door = false
		if _play.can_go_next_door():
			_play.go_next_door()
			_save()
		Route.straight_in = true
	else:
		Route.to_arcade = true
	Route.go(self, Route.GAME)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST:
		_go_on()
	elif _sounds and (what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_RESUMED):
		_sounds.pause(what == NOTIFICATION_APPLICATION_PAUSED)
