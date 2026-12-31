class_name Page
extends Control
## One screen in front of the garden. `Main` puts it up, tells it about touches on the garden, and asks it
## which part of the screen the bed should fit in.

var main: Main


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


## What this screen does when Android's back is pressed. False closes the game.
func back() -> bool:
	return false


## The bit of the screen with nothing in front of it, in this page's own points.
func clear_part() -> Rect2:
	return Rect2(0, 92, size.x, size.y - 92 - 70)


func pressed_garden(_spot: Vector2, _point: Vector2) -> void:
	pass


func dragged_garden(_spot: Vector2, _point: Vector2) -> void:
	pass


func let_go_garden(_spot: Vector2, _point: Vector2) -> void:
	pass


## The system took the finger away: a phone call, or a swipe from the edge.
func lost_touch() -> void:
	pass


## Dims the garden, for when a sheet's what you should be looking at.
func shade(much := 0.35) -> void:
	var dim := ColorRect.new()
	dim.color = Color(Color(0.05, 0.09, 0.06), much)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	dim.offset_left = -400
	dim.offset_right = 400
	dim.offset_top = -200
	dim.offset_bottom = 200
	add_child(dim)
	move_child(dim, 0)


## A panel along the bottom.
func sheet(gap := 12) -> VBoxContainer:
	var stack := Ui.panel(self, Ui.DARK, 26, 18)
	stack.add_theme_constant_override("separation", gap)
	foot(stack.get_parent())
	return stack


## Along the bottom, in the middle, and no wider than a phone.
func foot(what: Control) -> void:
	Ui.pin(what, 12, NAN, 12, 12)
	var spare := maxf(0.0, (main.room_size().x - Ui.WIDEST) * 0.5)
	what.offset_left += spare
	what.offset_right -= spare


## A whole dark page with a way back at the top. Gives you the part under the title, which scrolls.
func whole_page(title: String, go_back: Callable) -> VBoxContainer:
	var back_colour := ColorRect.new()
	back_colour.color = Ui.DARK
	back_colour.set_anchors_preset(Control.PRESET_FULL_RECT)
	back_colour.offset_left = -400
	back_colour.offset_right = 400
	back_colour.offset_top = -200
	back_colour.offset_bottom = 200
	add_child(back_colour)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 14)
	add_child(stack)
	Ui.pin(stack, 12, 12, 12, 0)
	var spare := maxf(0.0, (main.room_size().x - Ui.WIDEST) * 0.5)
	stack.offset_left += spare
	stack.offset_right -= spare
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 14)
	stack.add_child(top)
	var arrow := Ui.button(top, "", go_back, false)
	Ui.dress(arrow, Ui.LEAF, Ui.WHITE, 26)
	arrow.custom_minimum_size = Vector2(52, 52)
	arrow.icon = Marks.back()
	arrow.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	Ui.label(top, title, 32, Ui.WHITE, Ui.title)
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	stack.add_child(scroll)
	var inside := VBoxContainer.new()
	inside.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	inside.add_theme_constant_override("separation", 10)
	scroll.add_child(inside)
	return inside
