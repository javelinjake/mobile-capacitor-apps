class_name Stage
extends Node3D
## The machine as you see it: the cabinet, the shelf, the bulbs, the coins and the glass.

var eye: Eye
var bulbs: Bulbs
var coins: CoinView
var dad: Dad
var gull: GullView
## The party piece and the ending.
var show_of: Show
## What this machine's own way of playing looks like.
var way: WayView
## The three prizes stood on top of it.
var on_top: OnTop
## 0 to 2: how many times the coins have been polished. It eases across, so you see it happen.
var polish := 0.0

## The middle of the machine's front edge, where the hopper lights go, and the bottom of it.
var lip: Vector3
var lip_foot: Vector3

var _machine: CoinMachine
var _table: Table
var _house := 1.0
var _facts := Shapes.facts()
## As many as the machine has.
var _shelves: Array[MeshInstance3D] = []
var _guards: MeshInstance3D
var _magnet: MeshInstance3D
var _plank: MeshInstance3D
var _sign: MeshInstance3D
var _plank_in := -1.0
var _sign_in := -1.0
var _rings: MeshInstance3D
var _pull_age := 9.0
## Everything the arcade's light falls on.
var _lit: Array[ShaderMaterial] = []


func _init(table: Table) -> void:
	_table = table
	_machine = table.machine
	var number := table.play.machine
	var still := _plate(Looks.art(number, "cabinet.png"), Rect2(0, 0, 1, 1))
	var props: Array = _facts.props
	var moving := _plate(Looks.art(number, "props.png"), Rect2(props[0], props[1], props[2] - props[0], props[3] - props[1]))
	_lit.append_array([still, moving])
	_piece(Machines.ALL[number].id + "/cabinet", still)
	for half: String in ["shelf"] if _machine.works.shelves.size() == 1 else [Machines.ALL[number].id + "/shelf_left", Machines.ALL[number].id + "/shelf_right"]:
		_shelves.append(_piece(half, moving))
	_guards = _piece("guards", moving)
	_magnet = _piece("magnet", moving)
	var late: Array = _facts.late
	var last := _plate(preload("res://art/late.png"), Rect2(late[0], late[1], late[2] - late[0], late[3] - late[1]))
	_lit.append(last)
	_plank = _piece("plank", last)
	_sign = _piece("sign", last)
	_plank.visible = false
	_sign.visible = false
	coins = CoinView.new(_machine, number, table.play.lucky, _lit)
	add_child(coins)
	gull = GullView.new(coins.metal, _lit)
	add_child(gull)
	way = WayView.of(table.way, self)
	add_child(way)
	on_top = OnTop.new(_point("head"))
	add_child(on_top)
	for material in _lit:
		material.set_shader_parameter("shine", Looks.art(number, "shine.png"))
	for name_of: String in ["heights", "soft_heights"]:
		for material in _lit:
			material.set_shader_parameter(name_of, coins.metal.get_shader_parameter(name_of))
	bulbs = Bulbs.new(_facts.bulbs)
	add_child(bulbs)
	eye = Eye.new(_facts)
	add_child(eye)
	dad = Dad.new(number, eye.basis)
	add_child(dad)
	show_of = Show.new(table.extras)
	add_child(show_of)
	lip = _point("lip")
	lip_foot = _point("foot")
	_add_rings()


## The middle of the top of its frame.
func head() -> Vector3:
	return _point("head")


func _point(name_of: String) -> Vector3:
	return Vector3(_facts[name_of][0], _facts[name_of][1], _facts[name_of][2])


## Rings of light over the bed, for when the magnet pulls.
func _add_rings() -> void:
	var sheet := PlaneMesh.new()
	sheet.size = Vector2(9.6, 3.6)
	var glow := ShaderMaterial.new()
	glow.shader = preload("res://look/pull.gdshader")
	_rings = MeshInstance3D.new()
	_rings.mesh = sheet
	_rings.material_override = glow
	_rings.position = Vector3(0, 0.55, Tuning.BED_END - 1.6)
	_rings.visible = false
	add_child(_rings)


## Something else in the machine that the arcade's light falls on.
func paint(colours: Array[Color]) -> ShaderMaterial:
	var made := CoinView.prize_paint(colours)
	_lit.append(made)
	return made


## Fits the machine between the money and the shop. Both are in the screen's units.
func fit(above: float, below: float) -> void:
	eye.fit(get_viewport().get_visible_rect().size, _facts, above, below)


func _plate(picture: Texture2D, part: Rect2) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = preload("res://look/plate.gdshader")
	material.set_shader_parameter("plate", picture)
	material.set_shader_parameter("plate_eye", Shapes.plate_eye(_facts))
	material.set_shader_parameter("part", Vector4(part.position.x, part.position.y, part.size.x, part.size.y))
	return material


func _piece(name_of: String, material: ShaderMaterial) -> MeshInstance3D:
	var piece := MeshInstance3D.new()
	piece.mesh = Shapes.mesh(name_of)
	piece.material_override = material
	add_child(piece)
	return piece


func show_upgrades(play: Play) -> void:
	_guards.visible = play.setting("guards") > 0.0
	_magnet.visible = play.setting("magnet") > 0.0
	on_top.show_prizes(play.standing)
	polish = 2.0 if play.setting("value") >= 4.0 else 1.0 if play.setting("value") >= 2.0 else 0.0


func _process(delta: float) -> void:
	for i in _shelves.size():
		var shelf := _machine.works.shelves[i]
		_shelves[i].position.z = lerpf(shelf.before, shelf.now, Engine.get_physics_interpolation_fraction()) - float(_facts.shelf_at)
	var shown: float = coins.metal.get_shader_parameter("polish") if coins.metal.get_shader_parameter("polish") != null else polish
	coins.metal.set_shader_parameter("polish", move_toward(shown, polish, delta * 0.7))
	_move_late_parts(delta)
	if _table.ending and not _table.ending.is_over():
		show_of.show_ending(_table.ending, delta)
	var bought := _table.ending != null and _table.ending.kind == Ending.Kind.BOUGHT and not _table.ending.is_over()
	coins.metal.set_shader_parameter("golden", minf(_table.ending.age / 2.6, 1.0) if bought else 0.0)
	var floating := _table.ending != null and _table.ending.kind == Ending.Kind.FLOAT
	for material in _lit:
		material.set_shader_parameter("house_light", show_of.light * _house * way.light)
		material.set_shader_parameter("shade_by", 0.25 if floating else 1.0)
	_pull_age += delta
	_rings.visible = _pull_age < 0.9
	if _rings.visible:
		(_rings.material_override as ShaderMaterial).set_shader_parameter("age", _pull_age / 0.9)


## 1 is the arcade as usual, 0 is a power cut.
func set_house_light(bright: float) -> void:
	_house = bright


func pull() -> void:
	_pull_age = 0.0
	eye.shake = maxf(eye.shake, 0.32)


## Dad gets the plank in, more or less.
func third_shelf() -> void:
	_plank_in = 0.0
	_plank.visible = true


func out_of_order() -> void:
	_sign_in = 0.0
	_sign.visible = true
	bulbs.mood = Bulbs.Mood.OFF


func _move_late_parts(delta: float) -> void:
	if _plank_in >= 0.0 and _plank_in < 1.0:
		_plank_in = minf(_plank_in + delta * 4.5, 1.0)
		var left := 1.0 - _plank_in * _plank_in
		_plank.transform = Transform3D(Basis(Vector3.BACK, left * 0.35), Vector3(9.0 * left, 2.2 * left, 1.5 * left))
	if _sign_in >= 0.0 and _sign_in < 1.0:
		_sign_in = minf(_sign_in + delta * 1.6, 1.0)
		# Drops in on its string and swings a little.
		var fall := 1.0 - pow(1.0 - _sign_in, 3.0)
		_sign.position.y = 5.0 * (1.0 - fall)
		_sign.rotation.z = sin(_sign_in * 9.0) * (1.0 - _sign_in) * 0.12


## Where something in the machine is on screen.
func on_screen(place: Vector3) -> Vector2:
	return eye.see(place)


## How big the machine is drawn, against filling a phone's width.
func scale_on_screen() -> float:
	return (on_screen(lip + Vector3(5, 0, 0)).x - on_screen(lip - Vector3(5, 0, 0)).x) / 486.0


func is_over_glass(tap: Vector2) -> bool:
	return tap.y > on_screen(_point("head")).y and tap.y < on_screen(lip).y


## Which way across the machine a tap is, in coin widths from the middle.
func aim(tap: Vector2) -> float:
	var from := eye.position
	var way := eye.way_to(tap)
	# The top of the glass is over the pins; lower down, a finger is over the shelf or the bed.
	var hit := from + way * ((from.z - Tuning.DROP_Z) / -way.z)
	if hit.y < Tuning.RAMP_FOOT:
		hit = from + way * ((from.y - Tuning.SHELF_TOP) / -way.y)
	return clampf(hit.x, -Tuning.DROP_REACH, Tuning.DROP_REACH)
