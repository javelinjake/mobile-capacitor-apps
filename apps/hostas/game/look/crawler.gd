class_name Crawler
extends Node3D
## One slug or snail, or the toy car that's pretending to be it.

## The order they're in in art/skins.png.
const ROWS: Array[StringName] = [&"grey", &"black", &"leopard", &"snail", &"baby", &"digger", &"orange"]
const HELD_AT := 1.15
## They're drawn a bit bigger than the rules think they are, so you can see who's who on a phone.
const DRAWN := 1.18

var slug: Slug
var held := false
## How high it is off the soil at a spot: `Callable(at: Vector2) -> float`.
var climb: Callable

var _cars: bool
var _body: MeshInstance3D
var _paint: ShaderMaterial
var _mound: MeshInstance3D
var _facing := 0.0
var _turning := 0.0
var _crawled := 0.0
var _curl := 0.0
var _stalks := 1.0
var _bob := 0.0
var _high := 0.0
var _steep := 0.0
var _near := 1.0


func _init(new_slug: Slug, cars: bool, ringed: bool) -> void:
	slug = new_slug
	_cars = cars
	_crawled = slug.wobble
	_facing = _angle(slug.dir)
	if cars:
		_paint = Models.paint("walker", {"rough": 0.28, "gloss": 0.6})
		_body = Models.piece(Models.mesh("toys", slug.kind), _paint)
	else:
		_paint = skin(slug.kind)
		_body = Models.piece(Models.mesh("slugs", slug.kind), _paint)
	_body.scale = Vector3.ONE * slug.big * DRAWN
	add_child(_body)
	if ringed:
		add_child(_ring())
	position = Vector3(slug.at.x, 0.0, slug.at.y)
	rotation.y = _facing


static func skin(kind: StringName) -> ShaderMaterial:
	return Models.paint("slug", {"skins": load("res://art/skins.png"), "wrinkles": load("res://art/skins_feel.png"), "row": ROWS.find(kind)})


## A pale ring round it, for anybody who can't make a brown slug out on brown soil.
func _ring() -> MeshInstance3D:
	var hoop := TorusMesh.new()
	hoop.inner_radius = 0.385
	hoop.outer_radius = 0.425
	hoop.rings = 28
	hoop.ring_segments = 4
	var made := Models.piece(hoop, plain(Color("f4f0d8")), false)
	made.scale = Vector3(0.66, 0.3, 1.0) * slug.big * DRAWN * (1.12 if _cars else 1.0)
	made.position.y = 0.03
	return made


## Paint that's the same colour whatever the light's doing.
static func plain(colour: Color) -> StandardMaterial3D:
	var made := StandardMaterial3D.new()
	made.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	made.albedo_color = colour
	if colour.a < 1.0:
		made.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	return made


static func _angle(dir: Vector2) -> float:
	return atan2(-dir.x, -dir.y)


## Lets go of it. From here on it's `Flung`'s to throw about.
func come_off() -> Crawler:
	held = false
	_stalks = 0.1
	if not _cars:
		_paint.set_shader_parameter("stalks", 0.1)
		_paint.set_shader_parameter("curl", 0.75)
	return self


## `part` is how far it is between the last step and the next one.
func follow(part: float, clock: float, delta: float, dark: float) -> void:
	var at := slug.before.lerp(slug.at, part)
	var moved := Vector2(position.x, position.z).distance_to(at)
	if moved < 1.0:
		_crawled += moved / (0.68 * slug.big * DRAWN)
	var under := slug.doing == Slug.Doing.UNDER
	var eating := slug.doing == Slug.Doing.EAT
	var up := climb.call(at) as float if climb.is_valid() and not under else 0.0
	var ahead := climb.call(at + slug.dir * 0.3) as float if climb.is_valid() and not under else 0.0
	_high = lerpf(_high, HELD_AT if held else up, 1.0 - exp(-delta * 16.0))
	_steep = lerpf(_steep, 0.0 if held else clampf(atan((ahead - up) / 0.3), -0.9, 0.9), 1.0 - exp(-delta * 7.0))
	position = Vector3(at.x, _high, at.y)
	rotation.x = _steep
	_near = lerpf(_near, 1.35 if held else 1.0, 1.0 - exp(-delta * 16.0))
	scale = Vector3.ONE * _near
	var want := _angle(slug.dir)
	var before := _facing
	_facing = lerp_angle(_facing, want, 1.0 - exp(-delta * 5.0))
	_turning = lerpf(_turning, clampf(angle_difference(before, _facing) / maxf(delta, 0.004) * 0.9, -1.0, 1.0), 1.0 - exp(-delta * 4.0))
	rotation.y = _facing
	_bob = lerpf(_bob, sin(clock * 8.0 + slug.wobble) if eating else 0.0, 1.0 - exp(-delta * 10.0))
	if _cars:
		_paint.set_shader_parameter("stride", _crawled * 2.0)
		_paint.set_shader_parameter("dark", dark)
		_body.rotation.x = _bob * 0.10 if eating else 0.5 * sin(clock * 9.0) if held else 0.0
		_body.position.y = 0.012 * absf(sin(clock * 24.0 + slug.wobble)) if slug.doing == Slug.Doing.CRAWL else 0.0
	else:
		_curl = lerpf(_curl, (0.55 + 0.25 * sin(clock * 7.0)) if held else 0.0, 1.0 - exp(-delta * 12.0))
		_stalks = lerpf(_stalks, 0.12 if held or slug.doing == Slug.Doing.TURNED and slug.wait > 4.0 else 0.75 if eating else 1.0, 1.0 - exp(-delta * 7.0))
		_paint.set_shader_parameter("crawled", _crawled + (clock * 0.5 if held else 0.0))
		_paint.set_shader_parameter("bend", _turning * 1.5)
		_paint.set_shader_parameter("curl", _curl)
		_paint.set_shader_parameter("stalks", _stalks)
		_paint.set_shader_parameter("bob", _bob)
		_paint.set_shader_parameter("dark", dark)
	_dig(under)


## Underground, and then the soil lifting where it's coming up.
func _dig(under: bool) -> void:
	var up := 0.0
	if under:
		up = clampf(1.0 - slug.wait / 1.8, 0.0, 1.0)
	if (under or _mound) and slug.kind == &"digger":
		if not _mound:
			_mound = Models.piece(Models.mesh("kit", "mound"), Models.paint("solid", {"rough": 0.95, "gloss": 0.1}))
			add_child(_mound)
		_mound.visible = up > 0.02 or not under
		_mound.scale = Vector3(1.0, 0.25 + 0.75 * up, 1.0) * (0.55 + 0.45 * up)
	_body.visible = not under or up > 0.55
	if under:
		_body.position.y = lerpf(-0.22, 0.0, smoothstep(0.55, 1.0, up))
