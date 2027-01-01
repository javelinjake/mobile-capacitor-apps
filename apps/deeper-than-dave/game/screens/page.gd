class_name Page
extends Screen
## A page you go into and come back out of: a title, a way back, and something to scroll.

signal back

var title := ""
var purse := -1
var list := Style.column(10)
var _money := Style.title("", 22, Style.DARK)
var _scroll := ScrollContainer.new()


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	var ground := ColorRect.new()
	ground.color = Style.DARK
	ground.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ground.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(ground)
	var leave := Chunky.round("back", Style.CARD)
	pin(leave, Style.EDGE, 20 + inset.x, 52)
	leave.pressed.connect(func() -> void: back.emit())
	var top := Style.title(title, 34)
	pin(top, Style.EDGE + 66, 21 + inset.x)
	if purse >= 0:
		var chip := Style.panel(Style.YELLOW, 16, 14, 6)
		chip.add_child(_money)
		pin(chip, Style.EDGE, 27 + inset.x, 0, false, true)
		show_purse(purse)
	_scroll.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_scroll.offset_top = 88 + inset.x
	_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	_scroll.scroll_deadzone = 8
	add_child(_scroll)
	var edge := MarginContainer.new()
	edge.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	edge.mouse_filter = Control.MOUSE_FILTER_PASS
	edge.add_theme_constant_override("margin_left", roundi(Style.EDGE))
	edge.add_theme_constant_override("margin_right", roundi(Style.EDGE))
	edge.add_theme_constant_override("margin_bottom", roundi(28 + inset.y))
	_scroll.add_child(edge)
	edge.add_child(list)
	fill()
	position.x = 60
	modulate.a = 0.0
	var move := create_tween().set_parallel()
	move.tween_property(self, "position:x", 0.0, 0.22).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	move.tween_property(self, "modulate:a", 1.0, 0.16)


## Leave room at the bottom for a button that's always there.
func keep_clear(high: float) -> void:
	_scroll.offset_bottom = -high - inset.y


func show_purse(much: int) -> void:
	_money.text = Style.money(much)


func fill() -> void:
	pass


## Everything on the page again, from scratch.
func refill() -> void:
	for each in list.get_children():
		list.remove_child(each)
		each.queue_free()
	fill()
