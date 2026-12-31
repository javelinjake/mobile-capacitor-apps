class_name ShelfScreen
extends Page
## Everything there is to find. What you've kept, what you've sold, and the shape of what you haven't got to yet.

var game: Game
var _about := Style.panel(Style.CARD, 20, 14, 12)


func _init() -> void:
	super()
	title = "Shelf"


func fill() -> void:
	var line := "%d of %d. " % [game.found.size(), Catalogue.count()]
	if game.found.is_empty():
		line += "It's all still down there."
	elif game.found.has("bath") and not game.shelf.has("bath"):
		line += "Dave's wife thinks you should have kept the bath."
	elif game.shelf.is_empty():
		line += "Keep a few. People come to look, and they pay a bit more for the rest."
	else:
		line += "People come to look at the ones you've kept, and pay a bit more for the rest."
	list.add_child(Style.words(line, 18, Style.CREAM))
	var grid := GridContainer.new()
	grid.columns = 3
	grid.mouse_filter = Control.MOUSE_FILTER_PASS
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 10)
	list.add_child(grid)
	for row: Array in Catalogue.ALL:
		grid.add_child(_card(row[0]))


func _card(id: String) -> Control:
	var card := Style.panel(Style.CARD, 18, 6, 8)
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.custom_minimum_size = Vector2(0, 128)
	card.mouse_filter = Control.MOUSE_FILTER_PASS
	var box := Style.column(2)
	card.add_child(box)
	var picture := Style.picture(id, 80)
	box.add_child(picture)
	var known := game.found.has(id)
	var words := Catalogue.title(id)
	if not known:
		picture.self_modulate = Color(0.055, 0.035, 0.025, 1)
		var starts := Catalogue.from(id)
		words = "Around here" if starts <= game.deepest else "Below %d m" % ceili(starts)
	elif not game.shelf.has(id):
		picture.self_modulate = Color(1, 1, 1, 0.42)
	var label := Style.words(words, 14, Style.WHITE if known else Style.QUIET, 700)
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(label)
	if known:
		var press := Button.new()
		press.flat = true
		press.focus_mode = Control.FOCUS_NONE
		press.mouse_filter = Control.MOUSE_FILTER_PASS
		press.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		for state: String in ["normal", "hover", "pressed", "hover_pressed"]:
			press.add_theme_stylebox_override(state, StyleBoxEmpty.new())
		card.add_child(press)
		press.pressed.connect(func() -> void: _tell(id))
	return card


func _tell(id: String) -> void:
	_about.queue_free()
	_about = PanelContainer.new()
	_about.add_theme_stylebox_override("panel", Style.sheet(Style.CARD_UP, 20, 14, 12))
	var inside := Style.row(12)
	_about.add_child(inside)
	inside.add_child(Style.picture(id, 92))
	var text := Style.column(1)
	text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	inside.add_child(text)
	text.add_child(Style.title(Catalogue.title(id), 19, Style.WHITE, true))
	text.add_child(Style.words(Catalogue.line(id), 16, Style.CREAM))
	var many := int(game.found[id])
	text.add_child(Style.words("Came from %d m down." % int(game.shelf[id]) if game.shelf.has(id) else "Sold %s." % ("it" if many == 1 else "all %d" % many), 15, Style.QUIET))
	foot(_about, 18 + inset.y, 12)
	_about.gui_input.connect(func(what: InputEvent) -> void:
		if what is InputEventMouseButton and what.pressed:
			_about.visible = false)
	slide_in(_about, Vector2(0, 50), 0.24)
