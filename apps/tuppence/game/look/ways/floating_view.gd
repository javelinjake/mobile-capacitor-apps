class_name FloatingView
extends WayView
## Space Race: the stars, drifting about.

const SIZE := 0.95

var _way: Floating
var _stars: Array[MeshInstance3D] = []
var _halos: Array[MeshInstance3D] = []
var _paint: ShaderMaterial
var _glow := ShaderMaterial.new()
var _clock := 0.0


func _init(way: Floating) -> void:
	_way = way


func begin() -> void:
	_paint = stage.paint(Looks.STAR)
	_paint.set_shader_parameter("glow", 0.55)
	_glow.shader = preload("res://look/ways/glow.gdshader")
	_glow.set_shader_parameter("colour", Color("#FFE08A"))


func _add_one() -> void:
	_stars.append(_solid("star", _paint))
	var card := QuadMesh.new()
	card.size = Vector2(2.3, 2.3)
	var halo := MeshInstance3D.new()
	halo.mesh = card
	halo.material_override = _glow
	add_child(halo)
	_halos.append(halo)


func _process(delta: float) -> void:
	_clock += delta
	while _stars.size() < _way.stars.size():
		_add_one()
	for i in _way.stars.size():
		var star := _way.stars[i]
		# It comes back by growing out of nothing, over the last bit of its time away.
		var grown := 1.0 - smoothstep(0.0, 0.5, star.away)
		_stars[i].visible = grown > 0.01
		_halos[i].visible = grown > 0.01
		var turn := Basis(Vector3.RIGHT, -0.62) * Basis(Vector3.UP, sin(_clock * 1.3 + star.turn) * 0.7) * Basis(Vector3.BACK, sin(_clock * 0.8 + star.turn) * 0.3)
		var at := Vector3(star.at.x, star.at.y, Tuning.DROP_Z)
		_stars[i].transform = Transform3D(turn.scaled(Vector3.ONE * SIZE * maxf(grown, 0.01)), at)
		_halos[i].transform = Transform3D(stage.eye.basis.scaled(Vector3.ONE * maxf(grown, 0.01) * (1.0 + sin(_clock * 2.6 + star.turn) * 0.1)), at - Vector3(0, 0.1, 0.3))
