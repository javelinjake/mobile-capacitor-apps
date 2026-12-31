class_name EveningPage
extends Page
## Putting things out. Pick something, then tap the bed. Tap it again and you've changed your mind.

var chosen: StringName = &""

var _tiles: Array[KitTile] = []
var _money: Label
var _tip: Label
var _sheet: Control
var _ghost: KitOut
var _ghost_ok := false
var _pressing := false
var _back_in: Placed
var _tip_until := 0


func _ready() -> void:
	var summer := main.game.summer
	var top := Ui.panel(self, Ui.DARK, 18, 14, 10)
	Ui.pin(top.get_parent(), 12, 12, NAN, NAN)
	Ui.night_name(top, summer.night)
	Ui.label(top, "%s, they reckon" % Words.slugs(summer.how_many(), main.settings.toy_cars), 16, Ui.PALE)
	var stop := main.round_button(self, Marks.pause(), main.pause)
	Ui.pin(stop, NAN, 12, 12, NAN)
	var tin := Ui.panel(self, Ui.DARK, 18, 14, 10)
	Ui.pin(tin.get_parent(), NAN, 12, 72, NAN)
	_money = Ui.label(tin, "", 24, Ui.LIME, Ui.title, HORIZONTAL_ALIGNMENT_RIGHT)
	Ui.label(tin, "in the tin", 16, Ui.WHITE, null, HORIZONTAL_ALIGNMENT_RIGHT)
	var stack := sheet(12)
	_sheet = stack.get_parent()
	_tip = Ui.para(stack, "", 17, Ui.WHITE)
	_tip.custom_minimum_size.y = 44
	_tip.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	var small := summer.night > 10
	var grid := GridContainer.new()
	grid.columns = 5 if small else 3
	grid.add_theme_constant_override("h_separation", 6 if small else 8)
	grid.add_theme_constant_override("v_separation", 6 if small else 8)
	stack.add_child(grid)
	for what in _on_the_shelf(summer):
		var tile := KitTile.new(what, small)
		tile.pressed.connect(choose.bind(what))
		grid.add_child(tile)
		_tiles.append(tile)
	Ui.button(stack, "Lights out", main.lights_out)
	refresh()


## What you've got, and the next thing you'll be able to get, so there's always something to look forward to.
static func _on_the_shelf(summer: Summer) -> Array[StringName]:
	var found: Array[StringName] = []
	var later: Array[StringName] = []
	for what in Things.ALL:
		(found if summer.known(what) else later).append(what)
	# Not if it'd need a row to itself. The bed wants the room.
	if summer.night > 1 and later and found.size() % (5 if summer.night > 10 else 3):
		found.append(later[0])
	return found


func choose(what: StringName) -> void:
	Ui.tapped.call()
	chosen = &"" if chosen == what else what
	refresh()


func refresh() -> void:
	var summer := main.game.summer
	_money.text = Words.money(summer.pennies)
	for tile in _tiles:
		tile.refresh(summer, tile.what == chosen)
	_tip_until = 0
	if chosen:
		_tip.text = Words.thing(chosen, main.settings.toy_cars)
	elif summer.out.any(func(placed: Placed) -> bool: return placed.fresh):
		_tip.text = "Tap something you've put out to have it back."
	else:
		var new := Things.new_on(summer.night)
		_tip.text = "New in the shed: %s. Pick something, then tap the bed." % Words.THINGS[new[0]][0].to_lower() if new and summer.night > 1 else "Pick something, then tap the bed."
	_tip.add_theme_color_override("font_color", Ui.WHITE)


func say(line: String) -> void:
	_tip.text = line
	_tip.add_theme_color_override("font_color", Ui.BAD)
	_tip_until = Time.get_ticks_msec() + 2200


func _process(_delta: float) -> void:
	if _tip_until and Time.get_ticks_msec() > _tip_until:
		refresh()


func clear_part() -> Rect2:
	return Rect2(0, 84, size.x, (_sheet.position.y if _sheet else size.y * 0.55) - 84 - 4)


func pressed_garden(spot: Vector2, point: Vector2) -> void:
	_pressing = true
	_back_in = main.game.summer.fresh_at(spot)
	if not _back_in and chosen:
		dragged_garden(spot, point)


## The thing itself goes along under your finger, so you can see where it'll be. A ring jumps to the plant.
func dragged_garden(spot: Vector2, _point: Vector2) -> void:
	if not _pressing or _back_in or not chosen:
		return
	var summer := main.game.summer
	var why := summer.why_not(chosen)
	_ghost_ok = not why and summer.fits(chosen, spot)
	var plant := summer.plant_for_ring(spot) if chosen == &"copper" else -1
	if _ghost and chosen == &"copper":
		_ghost.queue_free()
		_ghost = null
	if not _ghost:
		_ghost = KitOut.new(chosen, summer.plant_size(plant) if plant >= 0 else 1.0, main.settings.toy_cars)
		main.garden.add_child(_ghost)
	var at := summer.plant_at(plant) if plant >= 0 else spot
	_ghost.position = Vector3(at.x, 0.05, at.y)
	_ghost.be_a_ghost(_ghost_ok)


func let_go_garden(spot: Vector2, _point: Vector2) -> void:
	if not _pressing:
		return
	_drop_ghost()
	_pressing = false
	var summer := main.game.summer
	if _back_in:
		if summer.fresh_at(spot) == _back_in and summer.take_back(_back_in):
			main.sounds.play("tap", -4.0, 0.8)
			main.kit_changed()
			refresh()
			_tip.text = "Back in the shed."
		return
	if not chosen:
		if spot.y < Beds.LOW + 0.6:
			say("Pick something first.")
		return
	var why := summer.why_not(chosen)
	if why or not summer.place(chosen, spot):
		Buzz.no()
		say(Words.why_not(why) + ".")
		return
	main.sounds.play({&"shells": "crunch", &"copper": "copper", &"wool": "crunch", &"ducks": "quack", &"pond": "plop"}.get(chosen, "drop"))
	if Things.ALL[chosen].cost:
		main.sounds.play("coin", -14.0)
	Buzz.pluck()
	main.kit_changed()
	if summer.why_not(chosen):
		chosen = &""
	refresh()


func lost_touch() -> void:
	_pressing = false
	_drop_ghost()


func _drop_ghost() -> void:
	if _ghost:
		_ghost.queue_free()
		_ghost = null


func back() -> bool:
	if chosen:
		chosen = &""
		refresh()
	else:
		main.pause()
	return true


func _exit_tree() -> void:
	_drop_ghost()
