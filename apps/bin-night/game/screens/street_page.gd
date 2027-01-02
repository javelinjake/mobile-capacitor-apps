class_name StreetPage
extends Page
## Who lives where, and how you've done.

var _scroll: ScrollContainer
var _next: Control


func _ready() -> void:
	var stack := dark_page()
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 8)
	stack.add_child(top)
	var words := VBoxContainer.new()
	words.add_theme_constant_override("separation", 0)
	words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(words)
	Ui.label(words, "Whose garden?", 25, Ui.WHITE, Ui.title)
	Ui.label(words, "%d of %d shoes back at the den" % [main.game.shoes_had(), Street.many()], 16, Ui.STARS)
	round_button(top, Marks.shoe(), main.show_den)
	round_button(top, Marks.settings(), main.show_settings)
	var rows := scrolling(stack)
	_scroll = rows.get_parent()
	for place in Street.many():
		_house(rows, place)
	var gap := Control.new()
	gap.custom_minimum_size.y = 16
	rows.add_child(gap)
	await get_tree().process_frame
	# If where you've got to is off the bottom, go down far enough to have it third from the top.
	if _next and _next.position.y + _next.size.y > _scroll.size.y:
		_scroll.scroll_vertical = int(rows.get_child(maxi(0, _next.get_index() - 2)).position.y)


func _house(rows: Node, place: int) -> void:
	var game := main.game
	var open := main.can_play(place)
	var for_sale := game.is_for_sale(place) and not open
	var row := Button.new()
	Ui.dress(row, Ui.NEXT_DOOR, Ui.WHITE)
	row.custom_minimum_size.y = 74
	row.disabled = not open and not for_sale
	row.pressed.connect(Ui._press.bind(main.show_buy if for_sale else main.play.bind(place)))
	rows.add_child(row)
	var line := HBoxContainer.new()
	line.set_anchors_preset(Control.PRESET_FULL_RECT)
	line.offset_left = 16
	line.offset_right = -14
	line.add_theme_constant_override("separation", 10)
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(line)
	var words := VBoxContainer.new()
	words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	words.alignment = BoxContainer.ALIGNMENT_CENTER
	words.add_theme_constant_override("separation", 0)
	words.mouse_filter = Control.MOUSE_FILTER_IGNORE
	line.add_child(words)
	var title := HBoxContainer.new()
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title.add_theme_constant_override("separation", 8)
	words.add_child(title)
	Ui.label(title, Words.name_of(place), 18, Ui.MOON, Ui.title)
	if game.shoes[place]:
		var had := TextureRect.new()
		had.texture = Marks.shoe(18)
		had.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
		had.modulate = Ui.STARS
		had.mouse_filter = Control.MOUSE_FILTER_IGNORE
		title.add_child(had)
	var who := Ui.para(words, Gardens.ALL[place].who, 16, Ui.WHITE)
	who.add_theme_constant_override("line_spacing", -1)
	if open:
		Marks.paws(line, game.best[place]).size_flags_vertical = Control.SIZE_SHRINK_CENTER
	else:
		var lock := TextureRect.new()
		lock.texture = Marks.lock()
		lock.stretch_mode = TextureRect.STRETCH_KEEP_CENTERED
		lock.custom_minimum_size = Vector2(44, 24)
		lock.modulate = Ui.STARS if for_sale else Color(Ui.STARS, 0.45)
		lock.mouse_filter = Control.MOUSE_FILTER_IGNORE
		line.add_child(lock)
		words.modulate.a = 0.85 if for_sale else 0.55
	if place == game.next_up():
		_next = row


func back() -> bool:
	main.show_title()
	return true
