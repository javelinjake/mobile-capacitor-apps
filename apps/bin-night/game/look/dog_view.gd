class_name DogView
extends Beast
## Susan, or one of the two that aren't. Asleep till something wakes her, and then as far as her lead goes.

const TINTS: Array[String] = ["ffffff", "c9b8a8", "a9acc4"]

## Where the lead's tied up, in the garden's own space.
var tied := Vector3.ZERO
var awake := false

var _lead: MeshInstance3D
var _bark := 0.0
var _up := 0.0


func _init(tint := 0) -> void:
	super("dog")
	quickest = 4.5
	middle = Vector3(-0.06, 0.47, 0.0)
	belly = 0.345
	waggy = 2.4
	puppet.paint.set_shader_parameter(&"tint", Color(TINTS[tint % TINTS.size()]))


func _ready() -> void:
	super()
	lying = 1.0
	var rope := ImmediateMesh.new()
	_lead = MeshInstance3D.new()
	_lead.mesh = rope
	_lead.material_override = Models.paint("leaf", {"glow": 0.25})
	_lead.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_lead.top_level = true
	add_child(_lead)


## Woken up, or joining in.
func bark() -> void:
	_bark = 1.0


## Not straight after the last one.
func can_bark() -> bool:
	return _bark <= -0.4


func _process(delta: float) -> void:
	lying = move_toward(lying, 0.0 if awake or absf(going.x) > 0.1 else 1.0, delta * (4.5 if awake else 1.1))
	_bark -= delta * 1.7
	barking = maxf(0.0, sin(clampf(_bark, 0.0, 1.0) * TAU * 2.0)) * float(awake)
	_up = move_toward(_up, float(awake), delta * 4.0)
	scared = 0.0
	super(delta)
	position.y = maxf(0.0, barking) * 0.05
	_draw_lead()


## It sags when there's some left.
func _draw_lead() -> void:
	var rope: ImmediateMesh = _lead.mesh
	rope.clear_surfaces()
	var neck := puppet.to_global(puppet.follow(&"neck", Vector3(0.25, 0.47, 0.0)))
	var long := neck.distance_to(tied)
	var sag := clampf(1.4 - long * 0.3, 0.05, 0.9)
	rope.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i in 15:
		var t := i / 14.0
		var at := tied.lerp(neck, t)
		at.y = maxf(0.03, at.y - sin(PI * t) * sag * 0.6)
		for side: float in [-1.0, 1.0]:
			rope.surface_set_normal(Vector3(0.0, 0.6, 0.8))
			rope.surface_set_color(Color("c9566f"))
			rope.surface_add_vertex(at + Vector3(0.0, side * 0.013, 0.02))
	rope.surface_end()
