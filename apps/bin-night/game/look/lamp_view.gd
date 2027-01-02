class_name LampView
extends Node3D
## A light on the back of a house, or a camera with one on it, and the bit of garden it's got its eye on.

const HIGH := 2.92

var lamp: Garden.Lamp
var patch: Patch
var feel := 0.0
var lit := 0.0
## Whether it can cast a shadow. Not on a slow phone.
var shadows := true

var _time := 0.0
var _light := SpotLight3D.new()
var _halo: MeshInstance3D
var _eye: MeshInstance3D
var _head := Node3D.new()
var _moths: Array[MeshInstance3D] = []
var _was_on := false
var _flicker := 0.0


func _init(of: Garden.Lamp, on_wall: bool) -> void:
	lamp = of
	patch = Patch.new(of.to - of.from, minf(of.high, 5.2))
	patch.quiet = of.hears
	add_child(patch)
	patch.position.x = (of.from + of.to) * 0.5
	if of.hears:
		return
	var back := Yard.WALL if on_wall else -2.75
	_head.position = Vector3(of.at, HIGH, back)
	add_child(_head)
	if not on_wall:
		var pole := Paints.piece("bits", "pole")
		pole.position = Vector3(of.at, 0.0, back - 0.05)
		add_child(pole)
	if of.swing != 0.0:
		var bracket := Paints.piece("bits", "bracket")
		bracket.position = _head.position
		add_child(bracket)
		_head.position += Vector3(0.0, 0.06, 0.20)
	_head.add_child(Paints.piece("bits", "camera" if of.swing != 0.0 else "lamp"))
	if of.swing == 0.0:
		_head.add_child(Paints.piece("bits", "lamp_glass", false))
	_light.light_color = Color("ffd58c")
	_light.spot_range = 9.5
	_light.spot_attenuation = 0.35
	_light.spot_angle_attenuation = 0.7
	_light.light_energy = 0.0
	_light.shadow_enabled = true
	_light.shadow_bias = 0.06
	_light.visible = false
	add_child(_light)
	_halo = glow(Color("ffe3a0"), 2.6, 1.0)
	_halo.position = _head.position + Vector3(0.0, 0.0, 0.34)
	_halo.visible = false
	add_child(_halo)
	_eye = glow(Color("ff6a4a"), 0.34, 1.0)
	_eye.position = _head.position + (Vector3(0.05, 0.045, 0.36) if of.swing != 0.0 else Vector3(0.0, -0.125, 0.19))
	add_child(_eye)
	for i in 3:
		var moth := Paints.piece("bits", "moth", false)
		moth.visible = false
		add_child(moth)
		_moths.append(moth)


static func glow(tone: Color, size: float, much: float) -> MeshInstance3D:
	var card := QuadMesh.new()
	var made := Models.piece(card, Models.paint("glow", {"tone": tone, "much": much}), false)
	made.scale = Vector3.ONE * size
	return made


func show_at(time: float, delta: float) -> void:
	_time += delta
	var middle := lamp.middle(time)
	patch.position.x = middle
	var on := lit > 0.0
	if on and not _was_on:
		_flicker = 0.22
	_was_on = on
	_flicker = maxf(0.0, _flicker - delta)
	# It thinks about it, the way they do.
	var bright := float(on) * (0.35 if _flicker > 0.06 and fmod(_flicker, 0.09) > 0.045 else 1.0)
	patch.feel = 0.0 if lamp.hears else feel
	patch.on = lerpf(patch.on, bright, 1.0 - exp(-delta * 26.0))
	if lamp.hears:
		return
	var from := _head.position + Vector3(0.0, -0.05, 0.36)
	var half := (lamp.to - lamp.from) * 0.5
	var at := Vector3(middle, 0.0, 0.1)
	_light.look_at_from_position(from, at)
	_light.spot_angle = clampf(rad_to_deg(atan(half / (at - from).length())) * 1.28, 20.0, 62.0)
	_light.visible = bright > 0.0
	_light.light_energy = 2.5 * bright
	_light.shadow_enabled = shadows
	if lamp.swing != 0.0:
		_head.look_at_from_position(_head.position, Vector3(middle, 0.6, 0.0), Vector3.UP, true)
	_halo.visible = on
	(_halo.material_override as ShaderMaterial).set_shader_parameter(&"much", bright)
	var blink := 0.25 + 0.20 * sin(_time * 3.0) if feel <= 0.0 else 0.6 + 0.4 * sin(_time * (14.0 + feel * 20.0))
	(_eye.material_override as ShaderMaterial).set_shader_parameter(&"much", blink * (0.0 if on else 1.0))
	(_eye.material_override as ShaderMaterial).set_shader_parameter(&"tone", Color("8fa4ff").lerp(Color("ff6a4a"), clampf(feel * 3.0, 0.0, 1.0)))
	for i in _moths.size():
		var moth := _moths[i]
		moth.visible = on
		if on:
			var t := _time * (2.1 + i * 0.7) + i * 2.0
			moth.position = _halo.position + Vector3(sin(t) * (0.22 + 0.1 * i) + sin(t * 2.7) * 0.07, cos(t * 1.3) * 0.18 + sin(t * 3.1) * 0.05, 0.12 + 0.1 * sin(t * 0.9))
			moth.rotation = Vector3(sin(_time * 50.0 + i) * 0.9, t, 0.0)
