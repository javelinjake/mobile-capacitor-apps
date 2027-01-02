class_name DenPage
extends Page
## Eighteen odd shoes.


func _ready() -> void:
	var inside := whole_page("The den", main.close_page)
	var had := main.game.shoes_had()
	var said := "%d of %d shoes. None of them match. You’ve checked." % [had, Street.many()]
	if had == 0:
		said = "No shoes yet. There’s one in every garden."
	elif main.game.shoes[0] and main.game.shoes[Street.many() - 1]:
		said = "%d of %d shoes. Two of them match. You’ve waited a long time for that." % [had, Street.many()]
	Ui.para(inside, said, 17)
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	inside.add_child(grid)
	for place in Street.many():
		_tile(grid, place)
	Ui.para(inside, "Real foxes do this. One in Berlin had over a hundred.", 17)
	var gap := Control.new()
	gap.custom_minimum_size.y = 16
	inside.add_child(gap)


func _tile(grid: Node, place: int) -> void:
	var got := main.game.shoes[place]
	var back := PanelContainer.new()
	back.add_theme_stylebox_override("panel", Ui.box(Ui.NEXT_DOOR, 16, 6, 8))
	back.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_child(back)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 2)
	back.add_child(stack)
	var shoe := Ui.picture(stack, "shoe_%d" % Street.no(place), Vector2(88, 62))
	if not got:
		# You can see there's one to have, but not whose.
		shoe.modulate = Color(Ui.BUTTON, 1.0)
		shoe.material = _flat()
	var name := Ui.label(stack, Words.DEN[Street.no(place)] if got else Words.name_of(place), 14, Ui.WHITE if got else Color(Ui.STARS, 0.6), Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
	name.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	name.custom_minimum_size.y = 34
	name.vertical_alignment = VERTICAL_ALIGNMENT_CENTER


static func _flat() -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = load("res://screens/shape_only.gdshader")
	return made


func back() -> bool:
	main.close_page()
	return true
