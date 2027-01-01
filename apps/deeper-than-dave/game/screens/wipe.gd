class_name Wipe
extends ColorRect
## Earth falling in over the screen, and out of the way again.

const LONG := 0.38
var _much := 0.0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	material = ShaderMaterial.new()
	(material as ShaderMaterial).shader = preload("res://look/wipe.gdshader")
	visible = false
	resized.connect(func() -> void: (material as ShaderMaterial).set_shader_parameter("size", size))


func close() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	visible = true
	await _move(0.0, 1.0)
	# One picture with nothing showing, so whatever's slow to get ready is slow behind this.
	await get_tree().process_frame


func open() -> void:
	await get_tree().process_frame
	await get_tree().process_frame
	await _move(1.0, 2.0)
	visible = false
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _move(from: float, to: float) -> void:
	_set_much(from)
	var move := create_tween()
	move.tween_method(_set_much, from, to, LONG).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	await move.finished


func _set_much(to: float) -> void:
	_much = to
	var stuff := material as ShaderMaterial
	stuff.set_shader_parameter("size", size)
	stuff.set_shader_parameter("much", to)
