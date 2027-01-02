class_name Heavens
extends Node3D
## The sky, the moon and how dark it is. The sky's a card a long way off that keeps up with the camera.

const FAR := 90.0

var moon := DirectionalLight3D.new()
var _card := MeshInstance3D.new()
var _paint: ShaderMaterial
var _world := WorldEnvironment.new()


func _init(raining := false) -> void:
	var air := Environment.new()
	air.background_mode = Environment.BG_COLOR
	air.background_color = Color("0c1433")
	air.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	air.ambient_light_color = Color("6f86d6")
	air.ambient_light_energy = 0.56
	air.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	_world.environment = air
	moon.light_color = Color("c3d2ff")
	moon.light_energy = 0.34 if raining else 0.62
	moon.rotation_degrees = Vector3(-46.0, 38.0, 0.0)
	moon.shadow_enabled = true
	moon.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	moon.directional_shadow_max_distance = 26.0
	moon.shadow_bias = 0.04
	moon.shadow_normal_bias = 1.0
	moon.shadow_opacity = 0.85
	var sheet := QuadMesh.new()
	sheet.size = Vector2.ONE
	_card.mesh = sheet
	_paint = Models.paint("sky", {"cloudy": float(raining)})
	_card.material_override = _paint
	_card.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_card.sorting_offset = -200.0


func _ready() -> void:
	add_child(_world)
	add_child(moon)
	add_child(_card)


## Keep the card filling the screen, with the moon and stars hardly moving.
func follow(camera: Camera3D) -> void:
	var size := get_viewport().get_visible_rect().size
	var high := 2.0 * FAR * tan(deg_to_rad(camera.fov) * 0.5) * 1.06
	var wide := high * size.x / maxf(size.y, 1.0)
	_card.global_transform = Transform3D(camera.global_basis.scaled_local(Vector3(wide, high, 1.0)), camera.global_position - camera.global_basis.z * FAR)
	var tall := high / wide
	_paint.set_shader_parameter(&"tall", tall)
	_paint.set_shader_parameter(&"moon", Vector2(0.74, tall * 0.885 - camera.global_position.y * 0.012))
	_paint.set_shader_parameter(&"moon_size", 0.115 if tall > 1.4 else 0.07)
	_paint.set_shader_parameter(&"moved", Vector2(camera.global_position.x * 0.004, 0.0))
