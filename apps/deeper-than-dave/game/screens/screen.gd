class_name Screen
extends Control
## What every screen has: room for the phone's own bits at the top and bottom, and which hand it's for.

var inset := Vector2.ZERO
var left_handed := false


func _init() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


## Pin something to the screen by its edges: how far in from the side and the top, or from the bottom if `up`.
func pin(what: Control, x: float, y: float, wide := 0.0, up := false, right := false) -> void:
	if what.get_parent() != self:
		add_child(what)
	what.anchor_left = 1.0 if right else 0.0
	what.anchor_right = what.anchor_left
	what.anchor_top = 1.0 if up else 0.0
	what.anchor_bottom = what.anchor_top
	what.grow_horizontal = Control.GROW_DIRECTION_BEGIN if right else Control.GROW_DIRECTION_END
	what.grow_vertical = Control.GROW_DIRECTION_BEGIN if up else Control.GROW_DIRECTION_END
	var from := -x if right else x
	what.offset_left = from - (wide if right else 0.0)
	what.offset_right = from + (0.0 if right else wide)
	what.offset_top = -y if up else y
	what.offset_bottom = what.offset_top


## Across the whole width, sat on the bottom.
func foot(what: Control, up := 0.0, side := Style.EDGE) -> void:
	if what.get_parent() != self:
		add_child(what)
	what.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	what.grow_vertical = Control.GROW_DIRECTION_BEGIN
	what.offset_left = side
	what.offset_right = -side
	what.offset_top = -up
	what.offset_bottom = -up


static func slide_in(what: Control, from := Vector2(0, 90), long := 0.32) -> void:
	what.modulate.a = 0.0
	await Engine.get_main_loop().process_frame
	if not is_instance_valid(what) or not what.is_inside_tree():
		return
	var home := what.position
	what.position = home + from
	var move := what.create_tween().set_parallel()
	move.tween_property(what, "position", home, long).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	move.tween_property(what, "modulate:a", 1.0, long * 0.5)
