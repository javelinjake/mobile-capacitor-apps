class_name NextDoorPage
extends Page
## The other four machines. The first is free to play to the end; these open together, once. What's round the
## back is a surprise, so it isn't mentioned. There's no
## shop behind this yet: in a playtest the button just opens them.

signal opened


func _init() -> void:
	super("Next door")
	body.add_child(Style.label("Four more machines", Style.heavy, 30))
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 12)
	body.add_child(grid)
	for i in range(1, Play.LAST + 1):
		var one := VBoxContainer.new()
		one.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		one.add_child(Style.framed(Looks.art(i, "card.png"), Vector2(0, 142)))
		one.add_child(Style.label(Machines.ALL[i].name, Style.strong, 22))
		grid.add_child(one)
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 26, 22))
	body.add_child(card)
	var list := VBoxContainer.new()
	list.add_theme_constant_override("separation", 10)
	card.add_child(list)
	for line: String in ["Each one plays its own way", "48 more upgrades and 20 more prizes", "A proper ending, about three and a half hours away", "Nothing else to buy. No coins, no adverts, no extras."]:
		list.add_child(Style.label(line, Style.strong, 23, Style.INK, true))
	body.add_child(Style.stretch())
	var open_them := Style.button("OPEN ALL FOUR")
	open_them.pressed.connect(func() -> void: opened.emit())
	body.add_child(open_them)
	var free := Style.label("Free while we’re testing.", Style.plain, 20, Style.QUIET)
	free.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(free)
