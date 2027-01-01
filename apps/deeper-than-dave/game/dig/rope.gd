class_name Rope
extends MeshInstance3D
## The rope down the hole. It remembers the middle of the way he came, so it hangs down that, and he's wound up along
## it. Drawn as one tube, bent to fit in the shader.

const EVERY := 0.5
const POINTS := 40
const THICK := 0.026

## Where the middle of his hole is, at every half metre down.
var line := PackedFloat32Array([0.0])

var _stuff: ShaderMaterial
var _slack := 0.0


func _ready() -> void:
	_stuff = Lamplight.add(Lamplight.fresh(preload("res://look/rope.gdshader")))
	material_override = _stuff
	mesh = _tube()
	custom_aabb = AABB(Vector3(-20, -1e5, -5), Vector3(40, 2e5, 10))


func _exit_tree() -> void:
	Lamplight.forget(_stuff)


## He's been this deep, here.
func came(chest: Vector2) -> void:
	var n := floori(-chest.y / EVERY)
	while line.size() <= n:
		var last := line[-1]
		line.append(lerpf(last, chest.x, 1.0 / (n - line.size() + 1)))


func x_at(y: float) -> float:
	var at := maxf(-y / EVERY, 0.0)
	var n := mini(floori(at), line.size() - 1)
	var m := mini(n + 1, line.size() - 1)
	return lerpf(line[n], line[m], at - floorf(at))


func smooth_x(y: float) -> float:
	return (x_at(y - 0.9) + x_at(y - 0.45) + x_at(y) * 2.0 + x_at(y + 0.45) + x_at(y + 0.9)) / 6.0


## Hang it from `top` down to `end`, following the hole. `straight` pulls it tight, and the bottom `held` metres go
## straight up through his hand.
func hang(top: float, end: Vector3, straight := 0.0, held := 0.0) -> void:
	var spots := PackedVector3Array()
	for n in POINTS:
		var t := float(n) / (POINTS - 1)
		var y := lerpf(end.y, top, t)
		var x := lerpf(smooth_x(y), 0.0, straight)
		# The last metre comes over to whatever's on the end.
		var near := 1.0 - smoothstep(held, held + 1.6, y - end.y)
		spots.append(Vector3(lerpf(x, end.x, near), y, lerpf(lerpf(-0.30, 0.02, smoothstep(-1.2, -0.3, y)), end.z, near)))
	_stuff.set_shader_parameter("spots", spots)


func _tube() -> ArrayMesh:
	var verts := PackedVector3Array()
	var ways := PackedVector3Array()
	var order := PackedInt32Array()
	const SIDES := 7
	const ROWS := 118
	for r in ROWS:
		for s in SIDES:
			var a := TAU * s / SIDES
			verts.append(Vector3(cos(a), float(r) / (ROWS - 1), sin(a)))
			ways.append(Vector3(cos(a), 0, sin(a)))
			if r + 1 < ROWS:
				var n := r * SIDES
				var t := (s + 1) % SIDES
				order.append_array([n + s, n + t, n + SIDES + s, n + t, n + SIDES + t, n + SIDES + s])
	var made := []
	made.resize(Mesh.ARRAY_MAX)
	made[Mesh.ARRAY_VERTEX] = verts
	made[Mesh.ARRAY_NORMAL] = ways
	made[Mesh.ARRAY_INDEX] = order
	var tube := ArrayMesh.new()
	tube.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, made)
	return tube
