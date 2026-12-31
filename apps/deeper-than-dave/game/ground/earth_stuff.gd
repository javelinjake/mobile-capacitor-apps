class_name EarthStuff
extends ShaderMaterial
## What the ground is drawn with. Keeps the picture's idea of the layers in step with where he is.

const BANDS := 8

var _shown := -1.0


func _init() -> void:
	shader = preload("res://ground/earth.gdshader")
	set_shader_parameter("earth", preload("res://art/earth.webp"))
	set_shader_parameter("earth_shape", preload("res://art/earth_shape.webp"))
	look(0.0, 0.0)


## `deep` is the true depth of the middle of the picture; `down` is how much the world has been shifted up.
func look(deep: float, down: float) -> void:
	set_shader_parameter("metres_down", down)
	if absf(deep - _shown) < 1.0:
		return
	_shown = deep
	send_bands(self, maxf(0.0, deep - 11.0))


static func send_bands(stuff: ShaderMaterial, from: float) -> void:
	var tops := PackedFloat32Array()
	var kinds := PackedInt32Array()
	var tints := PackedVector3Array()
	for band: Array in Layers.from(from, BANDS):
		tops.append(band[0])
		kinds.append(band[1])
		tints.append(band[2])
	stuff.set_shader_parameter("band_top", tops)
	stuff.set_shader_parameter("band_kind", kinds)
	stuff.set_shader_parameter("band_tint", tints)
