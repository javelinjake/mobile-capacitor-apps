class_name Main
extends Node
## Everything meets here: the rules, the garden, the sounds, and whichever screen's up. The rules never know
## about any of it.

## How long the garden's left alone after the last of the night before the morning's sheet comes up.
const DAWN := 1.1
## A slow phone catches up a bit at a time, or not at all.
const MOST_STEPS := 8

## Where it's all kept. Tests keep theirs somewhere else.
var settings_file := Settings.PLACE
var garden_file := Shelf.GARDEN

var settings := Settings.new()
var game := Game.new()
var shop := Shop.new()
var night: Night
var speed := 1

var stage := Stage.new()
var garden := stage.garden
var hand := Hand.new()
var sounds: Sounds
var quality := Quality.new()
## Where the bed was fitted before a sheet came up over it, so it doesn't jump about.
var window_before := Rect2(0, 100, 390, 660)

var _layer := CanvasLayer.new()
var _room := Control.new()
var _page: Page
## Screens underneath the one that's up, to go back to.
var _under: Array[Page] = []
var _paused := false
var _left_over := 0.0
var _finger := -1
var _dawning := -1.0


func _ready() -> void:
	settings.open(Shelf.fetch(settings_file))
	game = Game.from_save(Shelf.fetch(garden_file))
	Buzz.on = settings.buzz
	sounds = Sounds.new(settings)
	add_child(sounds)
	stage.sounds = sounds
	for piece: Node in [stage, quality]:
		add_child(piece)
	garden.add_child(hand)
	hand.main = self
	add_child(_layer)
	_layer.add_child(_room)
	_room.mouse_filter = Control.MOUSE_FILTER_IGNORE
	Ui.tapped = func() -> void:
		sounds.play("tap", -9.0)
		Buzz.little()
	get_viewport().size_changed.connect(_fit)
	_fit()
	shop.paid = game.bought
	shop.answered.connect(_shop_said)
	quality.settings = settings
	quality.layer = _layer
	quality.garden = garden
	settings_changed()
	await _get_ready()
	show_title()
	if game.bought:
		shop.check()


## A phone works out how to draw something the first time it sees it, and that takes long enough to notice. So
## it sees one of everything now, behind a curtain that looks like the game still opening.
func _get_ready() -> void:
	var curtain := ColorRect.new()
	curtain.color = Ui.DARK
	curtain.set_anchors_preset(Control.PRESET_FULL_RECT)
	_layer.add_child(curtain)
	stage.set_out(game.summer)
	garden.mood = Garden.Mood.NIGHT
	garden.light(0.0)
	var one_of_each := stage.one_of_each()
	for i in 4:
		await get_tree().process_frame
	one_of_each.queue_free()
	garden.mood = Garden.Mood.EVENING
	garden.light(0.0)
	var up := create_tween()
	up.tween_interval(0.1)
	up.tween_property(curtain, "modulate:a", 0.0, 0.35)
	up.tween_callback(curtain.queue_free)


## Keeps the screens clear of notches and round corners. The garden goes right to the edges.
func _fit() -> void:
	var whole := _whole()
	var window := Vector2(DisplayServer.window_get_size())
	var safe := Rect2(DisplayServer.get_display_safe_area())
	var inset := [0.0, 0.0]
	if OS.has_feature("mobile") and window.y > 0.0 and safe.size.y > 0.0:
		inset = [safe.position.y / window.y * whole.y, maxf(0.0, (window.y - safe.end.y) / window.y * whole.y)]
	_room.position = Vector2(0, inset[0])
	_room.size = whole - Vector2(0, inset[0] + inset[1])


func _whole() -> Vector2:
	return get_viewport().get_visible_rect().size


func room_size() -> Vector2:
	return _room.size


## ---- Which screen's up ----


## Puts one up in place of whatever's there.
func go(page: Page) -> void:
	for old in _under:
		old.queue_free()
	_under.clear()
	if _page:
		_page.queue_free()
	_page = null
	_open(page)


func _open(page: Page) -> void:
	_finger = -1
	page.main = self
	_page = page
	_room.add_child(page)


## Puts one up on top, to come back from.
func over(page: Page) -> void:
	if _page:
		_page.visible = false
		_under.append(_page)
	_page = null
	_open(page)


func close_page() -> void:
	if not _under:
		show_title()
		return
	_page.queue_free()
	_page = _under.pop_back()
	_page.visible = true


func ask(title: String, words: String, yes: String, on_yes: Callable, no := "", on_no := Callable()) -> void:
	go(AskPage.new(title, [words] as Array[String], yes, on_yes, no, on_no))


func round_button(parent: Node, picture: Texture2D, action: Callable) -> Button:
	var made := Ui.button(parent, "", action, false)
	Ui.dress(made, Ui.DARK, Ui.WHITE, 26)
	made.custom_minimum_size = Vector2(52, 52)
	made.icon = picture
	made.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	return made


func show_title() -> void:
	_end_night()
	stage.set_out(game.summer)
	garden.mood = Garden.Mood.EVENING
	sounds.around = "evening"
	go(TitlePage.new())


func show_who() -> void:
	over(WhoPage.new())


func show_settings() -> void:
	over(SettingsPage.new())


func settings_changed() -> void:
	Buzz.on = settings.buzz
	Shelf.keep(settings_file, settings.to_save())
	stage.dress_up(settings.toy_cars, settings.outlines)
	stage.kit_changed(game.summer)


## ---- The summer ----


func save() -> void:
	Shelf.keep(garden_file, game.to_save())


func start_again() -> void:
	game.start_again(randi() % 1000000 + 1)
	save()
	evening()


func carry_on() -> void:
	match game.summer.phase:
		Summer.Phase.MORNING:
			_morning_page()
		Summer.Phase.SHOW:
			_to_show()
		_:
			evening()


func evening() -> void:
	_end_night()
	stage.set_out(game.summer)
	garden.mood = Garden.Mood.EVENING
	sounds.around = "evening"
	var summer := game.summer
	if Beds.is_first(summer.night) and summer.night > 1 and not summer.out:
		_new_bed(summer)
		return
	go(EveningPage.new())


## What you're told the first time you see a bed.
func _new_bed(summer: Summer) -> void:
	var to_work := func() -> void: go(EveningPage.new())
	if summer.bed() == 1:
		ask("The shady side", "It's damp round here, so there's more of them, and some live under the shed. Ten nights until you open the garden for charity.", "Get on with it", to_work)
		return
	var note := Words.note(summer.gone, settings.toy_cars)
	go(AskPage.new("Next door's", ["Number 8's gone on holiday, and you said you'd water. There's a note on the greenhouse.", "\"%s\"" % note, Words.confession(summer.gone)] as Array[String], "Say nothing", to_work))


func lights_out() -> void:
	save()
	night = game.summer.lights_out()
	night.hands = 2.0 if settings.slow_night else 1.0
	_paused = false
	_left_over = 0.0
	_dawning = -1.0
	stage.crowd.clear()
	garden.mood = Garden.Mood.NIGHT
	garden.aim = Vector2(0.0, -0.5)
	sounds.around = "night"
	go(DarkPage.new())


func pause() -> void:
	hand.drop()
	_paused = true
	window_before = garden.eye.window
	go(PausePage.new())


func unpause() -> void:
	_paused = false
	if night:
		go(DarkPage.new())
	else:
		go(EveningPage.new())


func leave_night() -> void:
	_end_night()
	# It's as it was when you turned the lights out.
	game = Game.from_save(Shelf.fetch(garden_file))
	show_title()


func _end_night() -> void:
	hand.empty()
	night = null
	_paused = false
	_dawning = -1.0
	stage.crowd.clear()


func _morning() -> void:
	for kind in _seen(night):
		game.meet(kind)
	_end_night()
	save()
	sounds.play("morning", -7.0)
	_morning_page()


func _morning_page() -> void:
	stage.set_out(game.summer)
	garden.mood = Garden.Mood.DAY
	sounds.around = "evening"
	go(MorningPage.new())


func dawn() -> void:
	game.summer.dawn()
	save()
	if game.summer.phase == Summer.Phase.SHOW:
		_to_show()
	else:
		evening()


func _to_show() -> void:
	stage.set_out(game.summer)
	garden.mood = Garden.Mood.DAY
	sounds.around = "evening"
	var summer := game.summer
	var rank := Judge.result(summer)
	var better := game.went(summer.bed(), rank) and rank > Judge.Rank.THANKS
	if summer.bed() == 1:
		var heads := Judge.heads(Judge.whole_bed(summer))
		better = heads > game.most_heads and game.most_heads > 0
		game.most_heads = maxi(game.most_heads, heads)
	save()
	stage.to_the_show(summer, rank)
	if garden.eye.at_table:
		garden.mood = Garden.Mood.INDOORS
	sounds.play("prize" if rank >= Judge.Rank.THIRD else "clap", -6.0)
	if rank >= Judge.Rank.THIRD:
		sounds.play("clap", -12.0)
	go(ShowPage.new(rank, better))


func after_show() -> void:
	if not game.can_go_on():
		if game.asked:
			ask("That was only May", "The rest's still there if you want it. It's in Settings too, if you've bought it before.", "Play May again", start_again, "%s for the other twenty nights" % Shop.PRICE, func() -> void: go(BuyPage.new()))
		else:
			game.asked = true
			save()
			go(BuyPage.new())
		return
	game.summer.move_on()
	save()
	if game.summer.phase == Summer.Phase.OVER:
		show_title()
	else:
		evening()


## ---- Buying it ----


func restore() -> void:
	shop.restore()


func _shop_said(what: Shop.Answer) -> void:
	Shop.settle(game, what)
	save()
	if _page is BuyPage:
		if what == Shop.Answer.BOUGHT:
			sounds.play("coin")
			after_show()
		else:
			(_page as BuyPage).answered(what)
	elif _page is SettingsPage:
		(_page as SettingsPage).say({
			Shop.Answer.FOUND: "Found it. All thirty nights are open.",
			Shop.Answer.NOTHING_FOUND: "The shop can't find anything you've bought.",
		}.get(what, "Couldn't get through to the shop."))


## For test builds: a garden that's got this far.
func jump_to(to: int) -> void:
	game.start_again(randi() % 1000000 + 1)
	var summer := game.summer
	while summer.night < to:
		summer.phase = Summer.Phase.MORNING
		summer.flung += 14
		summer.gone += 9
		summer.dawn()
		summer.move_on()
	summer.pennies = 1500
	if to > 10:
		game.bought = true
		shop.paid = true
	save()
	evening()


func kit_changed() -> void:
	stage.kit_changed(game.summer)


## You tried to pick one up, and you couldn't.
func refused() -> void:
	sounds.play("tap", -4.0, 0.55)
	if _page is DarkPage:
		(_page as DarkPage).shake_hands()


func thrown(slug: Slug, dir: Vector2, how_fast: float, metres: float) -> void:
	var went := Night.goes(slug, metres)
	stage.throw(slug, dir, went, night.fling(slug, metres))
	if _page is DarkPage:
		(_page as DarkPage).flicked(how_fast, went)


## ---- Every frame ----


func _seen(last: Night) -> Array[StringName]:
	return last.seen if last else [] as Array[StringName]


func _process(delta: float) -> void:
	delta = minf(delta, 0.1)
	if night and not _paused:
		_run_night(delta)
	var summer := game.summer
	for i in garden.plants.size():
		garden.plants[i].show_left(summer.leaf[i] if summer else 1.0, delta)
	stage.follow(night, _left_over / Night.STEP, delta, _paused)
	if _page:
		if hand.held or _finger >= 0:
			pass
		elif _page.size.y > 1.0:
			var part := _page.clear_part()
			garden.eye.window = Rect2(part.position + _room.position, part.size)
	garden.eye.lean = lerpf(garden.eye.lean, 1.0 if _page is EveningPage else 0.0, 1.0 - exp(-delta * 5.0))
	garden.eye.settle(delta)


func _run_night(delta: float) -> void:
	if night.over:
		_dawning -= delta
		if _dawning <= 0.0:
			_morning()
		return
	_left_over += delta * speed * (0.5 if settings.slow_night else 1.0)
	var steps := 0
	while _left_over >= Night.STEP and steps < MOST_STEPS and not night.over:
		night.step()
		_left_over -= Night.STEP
		steps += 1
	if steps == MOST_STEPS:
		_left_over = 0.0
	if steps:
		garden.show_slime(game.summer.slime)
	stage.hear(night)
	if night.news and _page is DarkPage:
		(_page as DarkPage).tell(Words.news(night.news[-1], settings.toy_cars))
	night.news.clear()
	sounds.munching(night.eating(), delta)
	if night.over:
		hand.drop()
		_dawning = DAWN
		garden.mood = Garden.Mood.DAY


## ---- Fingers, and Android's back ----


func _unhandled_input(event: InputEvent) -> void:
	if not _page:
		return
	if event is InputEventScreenTouch:
		var touch := event as InputEventScreenTouch
		if touch.pressed and _finger < 0:
			_finger = touch.index
			garden.aim = garden.eye.ground(touch.position)
			_page.pressed_garden(garden.aim, touch.position)
		elif not touch.pressed and touch.index == _finger:
			_finger = -1
			if touch.canceled:
				_page.lost_touch()
			else:
				_page.let_go_garden(garden.eye.ground(touch.position), touch.position)
	elif event is InputEventScreenDrag and (event as InputEventScreenDrag).index == _finger:
		var drag := event as InputEventScreenDrag
		garden.aim = garden.eye.ground(drag.position)
		_page.dragged_garden(garden.aim, drag.position)


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_WM_GO_BACK_REQUEST:
			if not _page or not _page.back():
				get_tree().quit()
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT:
			if OS.has_feature("mobile") and _page is DarkPage:
				_page.lost_touch()
				_finger = -1
				if what == NOTIFICATION_APPLICATION_PAUSED:
					pause()
