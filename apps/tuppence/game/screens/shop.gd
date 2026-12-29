class_name Shop
extends PanelContainer
## The three upgrades on offer. The whole row buys, not just the price.

signal wanted(id: StringName)

const ROW_HIGH := 84.0

var _rows: Array[ShopRow] = []
var _list := VBoxContainer.new()
var _hint := Style.label("", Style.strong, 22, Style.INK, true)


func _init() -> void:
	var panel := Style.sheet(Style.WHITE, 26, 12, true)
	panel.content_margin_top = 8
	panel.content_margin_bottom = 8
	add_theme_stylebox_override("panel", panel)
	_list.add_theme_constant_override("separation", 0)
	add_child(_list)
	for i in Config.OFFERS:
		var row := ShopRow.new()
		row.custom_minimum_size.y = ROW_HIGH
		row.wanted.connect(func(id: StringName) -> void: wanted.emit(id))
		_rows.append(row)
		_list.add_child(row)
	_hint.custom_minimum_size.y = ROW_HIGH
	_hint.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_list.add_child(_hint)


func show_play(play: Play) -> void:
	var offers := play.offers()
	for i in _rows.size():
		_rows[i].visible = i < offers.size()
		if i < offers.size():
			_rows[i].show_offer(offers[i], play.money)
	var left := Upgrades.ALL.size() - play.owned.size()
	_hint.visible = left < Config.DAD_HINTS_AT + 1 and left > 0
	if _hint.visible:
		_hint.text = "Dad’s been to the skip. He’s found a third shelf." if left == 1 else "%s more, then Dad’s got an idea about a third shelf." % ("One" if left == 2 else "Two")
