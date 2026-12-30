class_name Shop
extends PanelContainer
## The three upgrades on offer. The whole row buys, not just the price. On a mended machine there's nothing to
## buy, so it shows the prizes instead.

signal wanted(id: StringName)
signal fresh_asked
signal another_asked

const ROW_HIGH := 84.0

var _rows: Array[ShopRow] = []
var _list := VBoxContainer.new()
var _push := LastPush.new()
var _mended := MendedCard.new()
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
	_push.custom_minimum_size.y = ROW_HIGH + 22.0
	_list.add_child(_push)
	_mended.custom_minimum_size.y = ROW_HIGH * Config.OFFERS
	_mended.fresh_asked.connect(fresh_asked.emit)
	_mended.another_asked.connect(another_asked.emit)
	_list.add_child(_mended)


func show_play(play: Play) -> void:
	var offers := play.offers()
	for i in _rows.size():
		_rows[i].visible = i < offers.size()
		if i < offers.size():
			_rows[i].show_offer(offers[i], play.money)
	_mended.visible = play.mended
	if play.mended:
		_mended.show_play(play)
	var left := 0 if play.mended else play.upgrades().size() - play.owned.size()
	_hint.visible = left > 1 and left <= Config.HINTS_AT
	if _hint.visible:
		_hint.text = play.about().hint
	_push.visible = left == 1
	if _push.visible:
		_push.show_play(play, offers[0].cost)


## The last upgrade costs more than everything else put together, so it gets a proper bar in real money.
class LastPush:
	extends Control
	var _money := 0.0
	var _price := 1.0
	var _words := ""

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func show_play(play: Play, price: float) -> void:
		_money = minf(play.money, price)
		_price = price
		_words = _how_long(price - play.money, play.takings.usual())
		queue_redraw()

	static func _how_long(short: float, a_second: float) -> String:
		if short <= 0.0:
			return "That’s it. Go on."
		if a_second <= 0.0:
			return "Not far now."
		var minutes := ceili(short / a_second / 60.0)
		if minutes <= 1:
			return "Nearly there. Less than a minute of coins."
		return "%s. About %d minutes of coins." % ["Nearly there" if minutes < 6 else "Not far now", minutes]

	func _draw() -> void:
		var wide := size.x - 12.0
		var full := clampf(_money / _price, 0.0, 1.0)
		draw_style_box(Style.sheet(Style.NOT_YET, 20, 0), Rect2(6, 10, wide, 40))
		if full > 0.02:
			draw_style_box(Style.sheet(Style.accent, 20, 0), Rect2(6, 10, maxf(wide * full, 40.0), 40))
		var said := "%s of %s" % [Money.say(_money), Money.say(_price)]
		var from := Vector2(6.0 + (wide - Style.heavy.get_string_size(said, HORIZONTAL_ALIGNMENT_LEFT, -1, 22).x) / 2.0, 38)
		draw_string_outline(Style.heavy, from, said, HORIZONTAL_ALIGNMENT_LEFT, -1, 22, 7, Color(Style.WHITE, 0.92))
		draw_string(Style.heavy, from, said, HORIZONTAL_ALIGNMENT_LEFT, -1, 22, Style.INK)
		var under := Vector2(6.0 + (wide - Style.strong.get_string_size(_words, HORIZONTAL_ALIGNMENT_LEFT, -1, 21).x) / 2.0, 82)
		draw_string(Style.strong, under, _words, HORIZONTAL_ALIGNMENT_LEFT, -1, 21, Style.QUIET)
