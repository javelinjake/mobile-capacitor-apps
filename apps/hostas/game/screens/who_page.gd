class_name WhoPage
extends Page
## Everybody you've met.

const ORDER: Array[StringName] = [&"grey", &"black", &"leopard", &"snail", &"baby", &"digger", &"orange", &"hedgehog"]


func _ready() -> void:
	var list := whole_page("Who's who", main.close_page)
	var cars := main.settings.toy_cars
	var strangers := 0
	for kind in ORDER:
		if kind not in main.game.met:
			strangers += 1
			continue
		var who := Words.who(kind, cars)
		var line := _card(list)
		Ui.picture(line, ("car_" if cars and kind != &"hedgehog" else "who_") + kind, Vector2(104, 76))
		var words := VBoxContainer.new()
		words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		words.alignment = BoxContainer.ALIGNMENT_CENTER
		words.add_theme_constant_override("separation", 2)
		line.add_child(words)
		Ui.para(words, who[0], 21, Ui.LIME, Ui.title)
		Ui.para(words, who[1], 16, Ui.WHITE)
	if strangers == ORDER.size():
		Ui.para(list, "Nobody yet. They come out when it's dark.", 18, Ui.WHITE)
	elif strangers:
		Ui.para(list, "One more to meet." if strangers == 1 else "%s more to meet." % Words.number(strangers).capitalize(), 17)
	if main.game.summer and main.game.summer.flung:
		Ui.para(list, "%d flung this summer. %d never came back." % [main.game.summer.flung, main.game.summer.gone], 17)


func _card(list: Node) -> HBoxContainer:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", Ui.box(Ui.LEAF, 20, 12, 6))
	card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	list.add_child(card)
	var line := HBoxContainer.new()
	line.add_theme_constant_override("separation", 14)
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card.add_child(line)
	return line


func back() -> bool:
	main.close_page()
	return true
