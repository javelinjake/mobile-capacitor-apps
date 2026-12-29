class_name ShopRow
extends Button
## One upgrade: its name, what it does and its price. Solid when you can afford it, pale when you can't.

signal wanted(id: StringName)

const PRICE_WIDE := 150.0

var _name := Style.label("", Style.strong, 25)
var _line := Style.label("", Style.plain, 20, Style.QUIET)
var _price := Style.label("", Style.bungee, 23, Style.WHITE)
var _box := Style.sheet(Style.RASPBERRY, 18, 6)
var _saved := ColorRect.new()
var _id: StringName
var _affordable := false
var _glow := 0.0


func _init() -> void:
	focus_mode = Control.FOCUS_NONE
	for state: String in ["normal", "hover", "disabled"]:
		add_theme_stylebox_override(state, StyleBoxEmpty.new())
	add_theme_stylebox_override("pressed", Style.sheet(Style.BLUSH, 18))
	var row := HBoxContainer.new()
	row.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 7)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(row)
	var words := VBoxContainer.new()
	words.alignment = BoxContainer.ALIGNMENT_CENTER
	words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	words.add_theme_constant_override("separation", -2)
	words.mouse_filter = Control.MOUSE_FILTER_IGNORE
	words.add_child(_name)
	words.add_child(_line)
	row.add_child(words)
	_price.custom_minimum_size = Vector2(PRICE_WIDE, 64)
	_price.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_price.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_price.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_price.add_theme_stylebox_override("normal", _box)
	row.add_child(_price)
	# How close you are, along the bottom of the price.
	_saved.color = Style.PINK
	_saved.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_price.add_child(_saved)
	pressed.connect(func() -> void: wanted.emit(_id))


func show_offer(upgrade: Dictionary, money: float) -> void:
	var price := Upgrades.price(upgrade)
	var affordable := money >= price
	if _id != upgrade.id:
		_id = upgrade.id
		_name.text = upgrade.name
		_line.text = upgrade.line
		_price.text = Money.say(price)
		_affordable = not affordable
		_glow = 0.0
	if affordable != _affordable:
		_affordable = affordable
		_box.bg_color = Style.RASPBERRY if affordable else Style.NOT_YET
		_box.border_width_bottom = 5 if affordable else 0
		_box.border_color = Style.RASPBERRY_DARK
		_price.add_theme_color_override("font_color", Style.WHITE if affordable else Style.QUIET)
		_glow = 1.0 if affordable else 0.0
		accessibility_name = "%s, %s, %s" % [upgrade.name, Money.say(price), "you can afford it" if affordable else "not yet"]
	_saved.position = Vector2(16, 53)
	_saved.size = Vector2((PRICE_WIDE - 32.0) * clampf(money / price, 0.0, 1.0), 4)
	# The first sliver of it is just a dot.
	_saved.visible = not affordable and _saved.size.x > 6.0


func _process(delta: float) -> void:
	if _glow > 0.0:
		_glow = maxf(_glow - delta * 2.2, 0.0)
		_price.pivot_offset = _price.size / 2.0
		_price.scale = Vector2.ONE * (1.0 + sin(_glow * PI) * 0.09)
