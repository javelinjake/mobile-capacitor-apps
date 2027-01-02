class_name Page
extends Control
## One screen in front of the garden. `Main` puts it up.

var main: Main


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


## What this screen does when Android's back is pressed. False closes the game.
func back() -> bool:
	return false


## Where the grass should come, as a share of the screen from the bottom.
func soil() -> float:
	return 0.35


## Dims the garden, for when a sheet's what you should be looking at.
func shade(much := 0.35) -> void:
	var dim := _all_over(Color(Color("060a1c"), much))
	move_child(dim, 0)


func _all_over(colour: Color) -> ColorRect:
	var made := ColorRect.new()
	made.color = colour
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(made)
	Ui.pin(made, -400, -200, -400, -200)
	return made


## A panel along the bottom.
func sheet(gap := 12) -> VBoxContainer:
	var stack := Ui.panel(self, Ui.MIDNIGHT, 26, 18)
	stack.add_theme_constant_override("separation", gap)
	foot(stack.get_parent())
	return stack


## Along the bottom, in the middle, and no wider than a phone.
func foot(what: Control) -> void:
	Ui.pin(what, 12, NAN, 12, 12)
	var spare := maxf(0.0, (main.room_size().x - Ui.WIDEST) * 0.5)
	what.offset_left += spare
	what.offset_right -= spare
	what.grow_vertical = Control.GROW_DIRECTION_BEGIN


## It comes up from the bottom, rather than just being there.
func slide_up(what: Control) -> void:
	what.modulate.a = 0.0
	await get_tree().process_frame
	if not is_instance_valid(what):
		return
	var home := what.position.y
	what.position.y = home + 46.0
	var going := create_tween().set_parallel().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	going.tween_property(what, "position:y", home, 0.32)
	going.tween_property(what, "modulate:a", 1.0, 0.18)


## A whole dark page with a way back at the top. Gives you the part under the title, which scrolls.
func whole_page(title: String, go_back: Callable) -> VBoxContainer:
	var stack := dark_page()
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 14)
	stack.add_child(top)
	round_button(top, Marks.back(), go_back)
	Ui.label(top, title, 28, Ui.WHITE, Ui.title)
	return scrolling(stack)


## Nothing but midnight, and somewhere to put things.
func dark_page() -> VBoxContainer:
	_all_over(Ui.MIDNIGHT).mouse_filter = Control.MOUSE_FILTER_STOP
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 14)
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(stack)
	Ui.pin(stack, 12, 12, 12, 0)
	var spare := maxf(0.0, (main.room_size().x - Ui.WIDEST) * 0.5)
	stack.offset_left += spare
	stack.offset_right -= spare
	return stack


static func scrolling(stack: VBoxContainer) -> VBoxContainer:
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	stack.add_child(scroll)
	var inside := VBoxContainer.new()
	inside.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	inside.add_theme_constant_override("separation", 8)
	scroll.add_child(inside)
	return inside


static func round_button(parent: Node, picture: Texture2D, action: Callable, colour := Ui.NEXT_DOOR) -> Button:
	var made := Ui.button(parent, "", action, false)
	Ui.dress(made, colour, Ui.WHITE, 26)
	made.custom_minimum_size = Vector2(52, 52)
	made.icon = picture
	made.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return made
