class_name GullView
extends Node3D
## The seagull: in over the top, down on to the coins, a lot of looking about, and off again. It's one
## body with two wings and two legs, and a coin in its beak that isn't its.

enum Part { GONE, COMING, STANDING, GOING }

const SIZE := 1.65
const COMES := 0.9
const GOES := 0.8
const PAINT := ["#F4F2EC", "#4B5A6E", "#F7A823", "#D8352A"]

var _part := Part.GONE
var _age := 0.0
var _place := Vector3.ZERO
var _shooed := false
var _wings: Array[MeshInstance3D] = []
var _coin: MeshInstance3D
var _body: MeshInstance3D


func _init(gold: ShaderMaterial, light: Array[ShaderMaterial]) -> void:
	visible = false
	scale = Vector3.ONE * SIZE
	var paint := CoinView.prize_paint(PAINT)
	light.append(paint)
	_body = _add("gull", paint, Vector3.ZERO)
	for side: float in [1.0, -1.0]:
		var wing := _add("gull_wing", paint, Vector3(0.2 * side, 0.16, -0.05))
		_wings.append(wing)
		_add("gull_leg", paint, Vector3(0.13 * side, -0.26, 0.02))
	_coin = _add("coin", gold, Vector3(0, 0.44, 1.12))
	# The same trick coin_view.gd uses to say which kind it is.
	_coin.transform = Transform3D(Basis(Vector3.RIGHT, 1.25).scaled_local(Vector3(0.5, 1.0 + (Tuning.Kind.GOLD + 0.5) * CoinView.TELL, 0.5)), _coin.position)


func _add(shape: String, paint: ShaderMaterial, at: Vector3) -> MeshInstance3D:
	var made := MeshInstance3D.new()
	made.mesh = Shapes.mesh(shape)
	made.material_override = paint
	made.position = at
	add_child(made)
	return made


func come(to: Vector3) -> void:
	_place = to + Vector3(0, 0.62 * SIZE, 0)
	_part = Part.COMING
	_age = 0.0
	_coin.visible = true
	visible = true


## Off it goes. Shooed, it drops what it had.
func go(shooed: bool) -> void:
	if _part == Part.GONE:
		return
	_part = Part.GOING
	_age = 0.0
	_shooed = shooed
	_coin.visible = not shooed


func is_standing() -> bool:
	return _part == Part.STANDING or _part == Part.COMING and _age > COMES * 0.6


func _process(delta: float) -> void:
	if _part == Part.GONE:
		return
	_age += delta
	match _part:
		Part.COMING:
			var t := minf(_age / COMES, 1.0)
			var ease_in := 1.0 - pow(1.0 - t, 2.0)
			position = (_place + Vector3(4.0, 6.5, 2.0)).lerp(_place, ease_in) + Vector3(0, sin(t * PI) * 0.6, 0)
			rotation = Vector3(-0.3 * (1.0 - t), lerpf(-1.0, 0.75, t), 0)
			_flap(sin(_age * 26.0) * 0.75 + 0.15, 0.0)
			if t >= 1.0:
				_part = Part.STANDING
				_age = 0.0
		Part.STANDING:
			# It looks one way, thinks about it, and looks the other. Now and then it hops.
			var look := 0.75 + sin(floorf(_age * 0.9) * 2.4) * 0.55
			rotation = Vector3(sin(_age * 5.0) * 0.03, lerp_angle(rotation.y, look, 1.0 - exp(-9.0 * delta)), 0)
			var hop := maxf(0.0, sin(_age * 7.0)) * (0.28 if fmod(_age, 3.4) < 0.45 else 0.0)
			position = _place + Vector3(0, hop + sin(_age * 3.0) * 0.015, 0)
			# Wings away once it has landed, and half out again for a hop.
			var folded := 0.4 if hop > 0.0 else smoothstep(0.0, 0.35, _age)
			_flap(0.15 + 0.5 * absf(sin(_age * 20.0)) * (1.0 - folded), folded)
		Part.GOING:
			var t := minf(_age / GOES, 1.0)
			position = _place + Vector3(-5.0, 8.5, 2.5) * t * t + Vector3(0, 0.8 * sin(t * PI), 0)
			rotation = Vector3(-0.45, lerpf(rotation.y, -0.9, 1.0 - exp(-10.0 * delta)), 0.2)
			_flap(sin(_age * (34.0 if _shooed else 22.0)) * 0.95 + 0.2, 0.0)
			if t >= 1.0:
				_part = Part.GONE
				visible = false


## `up` is how high the wings are, in radians. `folded` tucks them in along its back.
func _flap(up: float, folded: float) -> void:
	for i in 2:
		var side := 1.0 - i * 2.0
		var tucked := Vector3(lerpf(1.0, 0.54, folded), 1.0, lerpf(1.0, 0.68, folded))
		# Folded, a wing points back along the body with its front edge down, flat against its side.
		var roll := Basis(Vector3.BACK, lerpf(up, -1.2, folded))
		_wings[i].basis = Basis.from_scale(Vector3(side, 1, 1)) * Basis(Vector3.RIGHT, folded * -0.16) * roll * Basis(Vector3.UP, folded * 1.8) * Basis.from_scale(tucked)
		_wings[i].position = Vector3(lerpf(0.2, 0.30, folded) * side, lerpf(0.16, 0.13, folded), lerpf(-0.05, 0.2, folded))
