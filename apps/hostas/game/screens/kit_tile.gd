class_name KitTile
extends Button
## One thing in the shed, with a picture of it, what it's called and what it costs.

var what: StringName

var _name: Label
var _price: Label
var _picture: TextureRect
var _dot: Panel


func _init(new_what: StringName, small: bool) -> void:
	what = new_what
	custom_minimum_size = Vector2(0, 66 if small else 82)
	size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var stack := VBoxContainer.new()
	stack.set_anchors_preset(Control.PRESET_FULL_RECT)
	stack.offset_top = 5
	stack.offset_bottom = -6
	stack.alignment = BoxContainer.ALIGNMENT_CENTER
	stack.add_theme_constant_override("separation", -1)
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(stack)
	_picture = Ui.picture(stack, "kit_" + what, Vector2(0, 36))
	if not small:
		_name = Ui.label(stack, Words.THINGS[what][0], 15, Ui.WHITE, Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
	_price = Ui.label(stack, "", 14, Ui.WHITE, null if not small else Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
	_dot = Panel.new()
	_dot.add_theme_stylebox_override("panel", Ui.box(Ui.LIME, 5))
	_dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_dot)
	Ui.pin(_dot, NAN, 8, 8, NAN)
	_dot.offset_left = -18
	_dot.offset_bottom = 18


func refresh(summer: Summer, chosen: bool) -> void:
	var known := summer.known(what)
	var why := summer.why_not(what)
	Ui.dress(self, Ui.LIME if chosen else Ui.LEAF, Ui.WHITE, 16)
	var ink := Ui.DARK if chosen else Ui.WHITE
	if _name:
		_name.add_theme_color_override("font_color", ink)
	_price.add_theme_color_override("font_color", ink if chosen or known and why != &"poor" else Ui.BAD if why == &"poor" else Ui.PALE)
	var cost: int = Things.ALL[what].cost
	_price.text = ("Night %d" % Things.ALL[what].from if not _name else Words.night(Things.ALL[what].from)) if not known else "%d left" % summer.shells_left if what == &"shells" else "It's out" if why == &"got_one" else Words.money(cost)
	disabled = not known
	modulate.a = 0.5 if not known else 0.72 if why and not chosen else 1.0
	_picture.modulate = Color.WHITE if known else Color(0.0, 0.0, 0.0, 0.45)
	_dot.visible = known and Things.ALL[what].from == summer.night and not chosen and summer.night > 1
