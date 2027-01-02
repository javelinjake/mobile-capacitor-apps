class_name Rings
extends Node3D
## Every noise, for your eyes: rings going out from where it came from. The louder, the wider.

const MANY := 8
const TAKES := 0.75

var on := true

var _cards: Array[MeshInstance3D] = []
var _ages := PackedFloat32Array()
var _next := 0


func _ready() -> void:
	var sheet := QuadMesh.new()
	for i in MANY:
		var card := Models.piece(sheet, Models.paint("ring"), false)
		card.visible = false
		add_child(card)
		_cards.append(card)
		_ages.append(1.0)


## `how` is how loud, out of a hundred. It's red if that's woken somebody.
func ring(at: Vector3, how: float, woke := false) -> void:
	if not on or how < 1.0:
		return
	var card := _cards[_next]
	card.position = at
	card.scale = Vector3.ONE * (0.55 + how * 0.055)
	var tone := Color("c9d2ff") if how < 25.0 else Color("ffd95e")
	(card.material_override as ShaderMaterial).set_shader_parameter(&"tone", Color("ff6a4a") if woke else tone * clampf(0.35 + how * 0.03, 0.4, 1.0))
	_ages[_next] = 0.0
	card.visible = true
	_next = (_next + 1) % MANY


func _process(delta: float) -> void:
	for i in MANY:
		if not _cards[i].visible:
			continue
		_ages[i] += delta / TAKES
		_cards[i].visible = _ages[i] < 1.0
		(_cards[i].material_override as ShaderMaterial).set_shader_parameter(&"age", _ages[i])
