class_name GardenView
extends Node3D
## The back garden: a painted picture with people standing about in it. You, Dave over the fence, and whatever came up
## in the bucket.

const SPOT := Vector3(0, 4.45, 9.9)
const PITCH := 14.5
const TALL := 52.0
const SHAPE := 1296.0 / 2396.0

const HERE := Vector3(1.52, 0, 0.95)
const DAVES := Vector3(2.62, 0.92, -6.35)

var camera := Camera3D.new()
var man := Body.make("man")
var dave := Body.make("dave")
var pail := Pail.new()
var clods := Clods.new()
var find: Node3D

var _pictures: ShaderMaterial
var _sun := DirectionalLight3D.new()
var _rope: MeshInstance3D
var _time := 0.0
var _pose := Pose.new()
var _daves := Pose.new()
var _hail := 0.0
var _cheer := 0.0
var _dave_turn := 0.0
var _find_in := 0.0
var _find_id := ""
var _leaving := []


func _ready() -> void:
	_pictures = ShaderMaterial.new()
	_pictures.shader = preload("res://look/picture.gdshader")
	_pictures.set_shader_parameter("picture", preload("res://art/garden.webp"))
	add_child(camera)
	camera.position = SPOT
	camera.rotation_degrees.x = -PITCH
	camera.near = 0.1
	camera.far = 80.0
	_pictures.set_shader_parameter("eye", Projection.create_perspective(TALL, SHAPE, 0.1, 80.0) * Projection(camera.transform.affine_inverse()))
	_backcloth()
	for what: String in ["garden_lawn", "garden_fence", "garden_winch"]:
		add_child(Lamplight.shape(what, _pictures))
	_sun.basis = Basis.looking_at(Vector3(0.42, -0.80, -0.62))
	_sun.light_energy = 0.5
	_sun.shadow_enabled = true
	_sun.shadow_opacity = 0.9
	_sun.shadow_blur = 1.6
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	_sun.directional_shadow_max_distance = 22.0
	add_child(_sun)
	for each: Node3D in [man, dave, pail, clods]:
		add_child(each)
	man.position = HERE
	dave.position = DAVES
	pail.position = Vector3(0.78, 0.50, 1.55)
	pail.still = true
	_rope = _hanging_rope()


## The sky and the houses, on one big sheet behind everything.
func _backcloth() -> void:
	var sheet := MeshInstance3D.new()
	var quad := QuadMesh.new()
	quad.size = Vector2(60, 60)
	sheet.mesh = quad
	sheet.position = Vector3(0, 5, -13)
	sheet.material_override = _pictures
	sheet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(sheet)


func _hanging_rope() -> MeshInstance3D:
	var rope := MeshInstance3D.new()
	var tube := CylinderMesh.new()
	tube.top_radius = 0.022
	tube.bottom_radius = 0.022
	tube.height = 5.0
	tube.radial_segments = 8
	rope.mesh = tube
	rope.position = Vector3(0, 0.0, 0.15)
	var stuff := StandardMaterial3D.new()
	stuff.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	stuff.albedo_color = Color("#efdca8")
	rope.material_override = stuff
	add_child(rope)
	return rope


func open(game: Game) -> void:
	man.set_tool("tool%d" % Tools.look(game.levels.tool))
	man.set_lamp(Config.look(game.levels.lamp))
	pail.set_level(Config.look(game.levels.bucket))
	fill(game)
	Lamplight.tell("daylight", 1.0)
	Lamplight.tell("lamp", Vector3(0, 1000, 0))


func fill(game: Game) -> void:
	var ids := []
	for it in game.bucket:
		if it.id != _find_id:
			ids.append(it.id)
	pail.fill(ids)


func say_hello() -> void:
	_hail = 2.6


func cheer() -> void:
	_cheer = 0.9


## Hold up one of the things he's found. Nothing puts it away.
func show_find(id: String) -> void:
	if find:
		_leaving.append([find, 0.0])
		find = null
	_find_id = id
	if id == "":
		return
	find = Node3D.new()
	var shape := Lamplight.shape("find_" + id)
	shape.scale = Vector3.ONE * 0.52 / Catalogue.size(id)
	find.add_child(shape)
	add_child(find)
	_find_in = 0.0
	pail.knock(1.2)


func update(delta: float) -> void:
	_time += delta
	_hail -= delta
	_cheer -= delta
	_fit()
	if _cheer > 0.0:
		Moves.cheer(_pose, 0.9 - _cheer, 1.0)
	else:
		Moves.stand(_pose, _time, 1.0)
	man.turned.rotation.y = -0.30 + 0.10 * sin(_time * 0.4)
	man.pose.ease(_pose, 1.0 - exp(-delta * 14.0))
	man.set_pose(delta)
	_dave_digs(delta)
	_spin(delta)


## Dave's either leaning over for a word or getting on with it.
func _dave_digs(delta: float) -> void:
	var quick := 12.0
	if _hail > 0.0:
		Moves.hail(_daves, 2.6 - _hail, -1.0)
		dave.turned.rotation.y = lerp_angle(dave.turned.rotation.y, -0.35, 1.0 - exp(-delta * 6.0))
	elif fmod(_time, 9.0) < 5.4:
		_dave_turn += delta / 0.55
		if _dave_turn >= 1.0:
			_dave_turn -= 1.0
			clods.throw(DAVES + Vector3(-0.35, 0.35, 0.3), Vector3(-1, 0.4, 0.2), Color("#8a5a3a"), 3, 1.0)
		Swings.pose(_daves, 6, Tools.Swing.DIG, _dave_turn, Vector2(-0.42, 0.02), Vector2(-0.35, -0.93), dave.turned.rotation.y, -1.0, _time)
		dave.turned.rotation.y = lerp_angle(dave.turned.rotation.y, -0.75, 1.0 - exp(-delta * 6.0))
		quick = 26.0
	else:
		Moves.stand(_daves, _time, 1.0)
		dave.turned.rotation.y = lerp_angle(dave.turned.rotation.y, -0.25, 1.0 - exp(-delta * 4.0))
	dave.pose.ease(_daves, 1.0 - exp(-delta * quick))
	dave.set_pose(delta)


func _spin(delta: float) -> void:
	if find:
		_find_in = minf(_find_in + delta / 0.5, 1.0)
		var t := 1.0 - pow(1.0 - _find_in, 3.0)
		find.position = pail.mouth().lerp(Vector3(-0.36, 1.42, 2.6), t) + Vector3(0, sin(_find_in * PI) * 0.5 + 0.03 * sin(_time * 2.0), 0)
		find.scale = Vector3.ONE * (0.25 + 0.75 * t) * (1.0 + 0.12 * sin(minf(_find_in, 1.0) * PI))
		find.rotation = Vector3(0.12, sin(_time * 0.9) * 0.7 + (1.0 - t) * 7.0, 0)
	for n in range(_leaving.size() - 1, -1, -1):
		_leaving[n][1] += delta / 0.32
		var shape: Node3D = _leaving[n][0]
		var t: float = _leaving[n][1]
		shape.scale = Vector3.ONE * maxf(1.0 - t * t, 0.01)
		shape.position.y += delta * 2.4 * t
		shape.rotation.y += delta * 9.0
		if t >= 1.0:
			shape.queue_free()
			_leaving.remove_at(n)


## The phone sees the middle of the picture, never past the edge of it, and it drifts a little.
func _fit() -> void:
	var size := get_viewport().get_visible_rect().size
	var shape := size.x / maxf(size.y, 1.0)
	var tall := tan(deg_to_rad(TALL) * 0.5) * minf(1.0, SHAPE * 0.97 / shape)
	camera.fov = rad_to_deg(atan(tall)) * 2.0
	camera.position = SPOT + Vector3(0.10 * sin(_time * 0.21), 0.05 * sin(_time * 0.17), 0)


## The spot on the screen over somebody's head, for what they're saying.
func over(who: Body, up := 1.75) -> Vector2:
	return camera.unproject_position(who.position + Vector3(0, up, 0))
