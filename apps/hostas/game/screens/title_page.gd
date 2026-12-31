class_name TitlePage
extends Page
## The front. One button that matters, and two that don't much.

var logo: TextureRect


func _ready() -> void:
	_dim_the_sky()
	logo = Ui.picture(self, "logo", Vector2(340, 190))
	Ui.pin(logo, 0, 44, 0, NAN)
	logo.offset_bottom = 234
	var under := sheet(12)
	var summer := main.game.summer
	if main.game.under_way():
		Ui.para(under, "%s, in %s. %s in the tin." % [Words.night(summer.night), Words.month(summer.night), Words.money(summer.pennies)], 19, Ui.WHITE)
		_best(under)
		Ui.button(under, "Carry on", main.carry_on)
		Ui.button(under, "Start the summer again", _sure, false)
	else:
		Ui.para(under, "You've grown something nice and the %s have heard. Ten nights until the village show." % ("cars" if main.settings.toy_cars else "slugs"), 19, Ui.WHITE)
		Ui.para(under, "Put things out in the evening. When it's dark, pick up a %s and fling it over the fence." % ("car" if main.settings.toy_cars else "slug"))
		_best(under)
		Ui.button(under, "Into the garden", main.start_again)
	var two := HBoxContainer.new()
	two.add_theme_constant_override("separation", 8)
	under.add_child(two)
	for one: Array in [["Who's who", main.show_who], ["Settings", main.show_settings]]:
		Ui.button(two, one[0], one[1], false).size_flags_horizontal = Control.SIZE_EXPAND_FILL


## A bit of evening behind the name, so whatever's over the fence doesn't fight with it.
func _dim_the_sky() -> void:
	var fade := Gradient.new()
	fade.set_color(0, Color(Ui.DARK, 0.82))
	fade.set_color(1, Color(Ui.DARK, 0.0))
	var dusk := GradientTexture2D.new()
	dusk.gradient = fade
	dusk.fill_to = Vector2(0, 1)
	dusk.width = 4
	var sky := TextureRect.new()
	sky.texture = dusk
	sky.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(sky)
	Ui.pin(sky, -400, -120, -400, NAN)
	sky.offset_bottom = 300


func _best(under: Node) -> void:
	var said: Array[String] = []
	for bed in main.game.best.size():
		var rank := main.game.best[bed]
		if rank >= 0:
			said.append("%s: %s." % [["The village show", "The open garden", "The big show"][bed], "%d people" % main.game.most_heads if bed == 1 else Words.RANKS[rank].to_lower() if rank else "you went"])
	if said:
		Ui.para(under, "Your best so far. " + " ".join(said), 16, Ui.LIME)


func _sure() -> void:
	main.ask("Start the summer again?", "You'll lose this one and go back to the first of May. Your rosettes stay.", "Start again", main.start_again, "Leave it", main.show_title)


func clear_part() -> Rect2:
	return Rect2(0, 200, size.x, size.y - 200 - 290)
