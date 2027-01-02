class_name Main
extends Node
## Everything meets here: the rules, the garden, the sounds, and whichever screen's up. The rules never know
## about any of it.

## A slow phone catches up a bit at a time, or not at all.
const MOST_STEPS := 8
## Near enough to a whole step. Without it a phone that draws in perfect time misses every so often by a hair.
const CLOSE := 0.0005
## How long you watch him go, or get shouted at, before the sheet comes up.
const AFTER_AWAY := 1.25
const AFTER_OI := 1.45
## The first look at somewhere new, from the far fence back to him.
const PAN := 2.6

## Where it's all kept. Tests keep theirs somewhere else.
var settings_file := Settings.PLACE
var street_file := Shelf.STREET

var settings := Settings.new()
var game := Game.new()
var shop := Shop.new()
var night: Night
var place := 0

var stage := Stage.new()
var sounds: Sounds
var quality := Quality.new()

var _layer := CanvasLayer.new()
var _room := Control.new()
var _curtain := Curtain.new()
var _page: Page
## Screens underneath the one that's up, to go back to.
var _under: Array[Page] = []
var _going := false
var _left_over := 0.0
var _ending := -1.0
var _pan := 0.0
var _seen_it: Array[int] = []
var _tick := 0.0
var _busy := false


func _ready() -> void:
	settings.open(Shelf.fetch(settings_file))
	game = Game.from_save(Shelf.fetch(street_file))
	sounds = Sounds.new(settings)
	for piece: Node in [sounds, stage, quality, _layer]:
		add_child(piece)
	stage.heard.connect(_heard)
	_layer.add_child(_room)
	_layer.add_child(_curtain)
	_room.mouse_filter = Control.MOUSE_FILTER_IGNORE
	Ui.tapped = func() -> void:
		sounds.play("tap", -10.0)
		Buzz.little()
	get_viewport().size_changed.connect(_fit)
	_fit()
	shop.paid = game.bought
	shop.answered.connect(_shop_said)
	quality.settings = settings
	quality.layer = _layer
	quality.stage = stage
	settings_changed()
	_front_garden()
	await _get_ready()
	go(TitlePage.new())
	_curtain.up(_page as TitlePage)
	if game.bought:
		shop.check()


## A phone works out how to draw something the first time it sees it, and that takes long enough to notice. So
## it sees one of everything now, behind the curtain.
func _get_ready() -> void:
	var one_of_each := stage.one_of_each()
	for i in 4:
		await get_tree().process_frame
	one_of_each.queue_free()


## Keeps the screens clear of notches and round corners. The garden goes right to the edges.
func _fit() -> void:
	var whole := get_viewport().get_visible_rect().size
	var window := Vector2(DisplayServer.window_get_size())
	var safe := Rect2(DisplayServer.get_display_safe_area())
	var inset := [0.0, 0.0]
	if OS.has_feature("mobile") and window.y > 0.0 and safe.size.y > 0.0:
		inset = [safe.position.y / window.y * whole.y, maxf(0.0, (window.y - safe.end.y) / window.y * whole.y)]
	_room.position = Vector2(0, inset[0])
	_room.size = whole - Vector2(0, inset[0] + inset[1])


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
	page.main = self
	_page = page
	_room.add_child(page)
	_rest_the_phone()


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
	_rest_the_phone()


## There's no need to draw a garden nobody can see.
func _rest_the_phone() -> void:
	get_viewport().disable_3d = _page is StreetPage or _page is DenPage or _page is SettingsPage


## Goes dark for a moment while somewhere else gets put up.
func _change(what: Callable) -> void:
	if _busy:
		return
	_busy = true
	await _curtain.between(what)
	_busy = false


## Number 2, with him up on the fence looking about.
func _front_garden() -> void:
	_going = false
	_ending = -1.0
	var still := Night.new(Garden.number(0))
	still.x = 8.4
	still.back = 1.7
	night = null
	stage.begin(still)
	stage.glance = Vector3(7.5, 1.75, 5.2)
	sounds.around = {"night": true}


func show_title() -> void:
	_change(func() -> void:
		_front_garden()
		go(TitlePage.new()))


func show_street() -> void:
	_going = false
	_ending = -1.0
	night = null
	sounds.around = {"night": true}
	go(StreetPage.new())


func show_den() -> void:
	over(DenPage.new())


func show_settings() -> void:
	over(SettingsPage.new())


func move_buttons() -> void:
	over(MovePage.new())


func show_buy() -> void:
	game.asked = true
	save()
	_change(func() -> void:
		if stage.garden != Garden.number(3):
			_at_susans()
		go(BuyPage.new()))


## Behind the page with the price on: him on top of the kennel, where she can't get him.
func _at_susans() -> void:
	_going = false
	night = null
	var still := Night.new(Garden.number(3))
	var kennel := still.garden.solid_is.find(&"kennel")
	still.x = (still.garden.solid_from[kennel] + still.garden.solid_to[kennel]) * 0.5
	still.y = still.garden.solid_high[kennel]
	still.on = &"kennel"
	still.dog_awake[0] = 1.0
	still.dog_x[0] = still.garden.solid_to[kennel] + 0.9
	stage.begin(still)
	stage.glance = Vector3(still.x + 0.35, 1.6, 4.9)


func settings_changed() -> void:
	Buzz.on = settings.buzz
	stage.rings.on = settings.show_noise
	Shelf.keep(settings_file, settings.to_save())
	if night:
		_suit(night)


func save() -> void:
	Shelf.keep(street_file, game.to_save())


func tell_once(what: String) -> bool:
	var first := game.tell_once(what)
	if first:
		save()
	return first


## ---- Playing ----


func can_play(at: int) -> bool:
	return game.is_open(at) or settings.any_garden and shop.pretend


func play(at: int) -> void:
	if not can_play(at):
		return
	_change(func() -> void:
		place = at
		_begin())


## Straight back in. Nobody wants to wait.
func again() -> void:
	if not _busy:
		_begin()


func _begin() -> void:
	night = Night.new(Garden.number(place))
	_suit(night)
	stage.begin(night)
	stage.glance = Vector3.INF
	_left_over = 0.0
	_ending = -1.0
	_tick = 0.0
	_going = true
	_pan = 0.0
	sounds.around = {"night": not night.garden.rain, "rain": night.garden.rain, "party": night.garden.music}
	var page := PlayPage.new()
	go(page)
	if place not in _seen_it and game.best[place] < 0:
		_seen_it.append(place)
		_pan = PAN
	page.say(night.garden.list.say, PlayPage.SAY_FOR + _pan)


func _suit(one: Night) -> void:
	one.patience = 2.0 if settings.slow_night else 1.0
	one.hops = settings.hop_for_me


func pause() -> void:
	if not _going or _ending >= 0.0:
		return
	_going = false
	go(PausePage.new())


func carry_on() -> void:
	_going = true
	go(PlayPage.new())


## What's next along. The shop comes up by itself once, and after that only if you go for a house that's shut.
func next_door() -> void:
	if can_play(place + 1):
		play(place + 1)
	elif game.is_for_sale(place + 1) and not game.asked:
		show_buy()
	else:
		show_street()


func _process(delta: float) -> void:
	delta = minf(delta, 0.1)
	if get_viewport().disable_3d:
		return
	if _page:
		stage.eye.soil = lerpf(stage.eye.soil, _page.soil(), 1.0 - exp(-delta * 6.0))
	if _pan > 0.0:
		_look_over(delta)
	elif _going and night.over == Night.Over.NOT_YET:
		_run(delta)
	elif _ending >= 0.0:
		_ending -= delta
		if _ending < 0.0:
			_going = false
			go(AwayPage.new() if night.over == Night.Over.AWAY else OiPage.new())
	stage.draw(maxf(0.0, _left_over / Night.STEP), delta, not _going and _ending < 0.0)
	sounds.around["hum"] = night != null and _going and Watch.any_lit(night)


## From the far fence back to him, so you know what you're in for. Press anything and it gets on with it.
func _look_over(delta: float) -> void:
	_pan -= delta
	var page := _page as PlayPage
	if _pan <= 0.0 or not page or page.pads.anything():
		get_on()
		return
	var k := smoothstep(0.0, 1.0, clampf((PAN - _pan - 0.35) / (PAN - 0.6), 0.0, 1.0))
	stage.glance = Vector3(lerpf(night.garden.wide - 2.5, night.x + 0.5, k), 1.8, lerpf(6.4, 4.9, k))


## Never mind the view.
func get_on() -> void:
	_pan = 0.0
	stage.glance = Vector3.INF


func _run(delta: float) -> void:
	var page := _page as PlayPage
	if not page:
		return
	_left_over += delta
	var steps := 0
	while _left_over >= Night.STEP - CLOSE and steps < MOST_STEPS and night.over == Night.Over.NOT_YET:
		stage.before_step()
		night.step(page.pads.go(), page.pads.sneak(), page.pads.take_jump())
		stage.stepped()
		_left_over -= Night.STEP
		steps += 1
	if steps == MOST_STEPS:
		_left_over = 0.0
	_nearly(delta)
	if not is_nan(night.garden.chair) and night.stirred <= 0.0:
		sounds.snoring(absf(night.garden.chair - night.x), delta)
	if night.over != Night.Over.NOT_YET:
		_finished(page)


## The buzz in your hand while a light's making its mind up, or somebody is.
func _nearly(delta: float) -> void:
	var most := night.seen
	for i in night.feel.size():
		if night.lit[i] <= 0.0 and not night.garden.lamps[i].hears:
			most = maxf(most, night.feel[i])
	_tick -= delta
	if most > 0.12 and _tick <= 0.0:
		_tick = lerpf(0.26, 0.07, most)
		Buzz.nearly(most)


func _finished(page: PlayPage) -> void:
	_left_over = 0.0
	page.pads.let_go()
	if night.over == Night.Over.AWAY:
		game.went(place, night)
		save()
		_ending = AFTER_AWAY
		sounds.play("away", -4.0)
		return
	_ending = AFTER_OI
	Buzz.oi()
	if night.over == Night.Over.CAUGHT:
		sounds.event(&"bark", 1.0, night.garden.no)
		page.shout("Woof!", stage.who_shouted())
	else:
		sounds.event(&"oi", 1.0, night.garden.no)
		page.shout("Oi!", stage.who_shouted())
	sounds.play("seen", -9.0)


func _heard(what: StringName, how: float) -> void:
	sounds.event(what, how, stage.garden.no)
	match what:
		&"click":
			Buzz.light()
		&"lid", &"brick":
			Buzz.lid()
		&"bone", &"shoe":
			Buzz.bone()
		&"bark", &"hen", &"cat":
			Buzz.bark()
	if Loud.LAND.has(what) and how > 7.0:
		Buzz.land()
	var page := _page as PlayPage
	var words := Words.about(what)
	if page and words:
		page.say(words, 3.2)


## ---- Buying it ----


func restore() -> void:
	shop.restore()


func _shop_said(what: Shop.Answer) -> void:
	Shop.settle(game, what)
	save()
	if _page is BuyPage:
		if what == Shop.Answer.BOUGHT:
			sounds.play("shoe", -3.0)
			show_street()
		else:
			(_page as BuyPage).answered(what)
	elif _page is SettingsPage:
		(_page as SettingsPage).say({
			Shop.Answer.FOUND: "Found it. The whole street’s open.",
			Shop.Answer.NOTHING_FOUND: "The shop can’t find anything you’ve bought.",
		}.get(what, "Couldn’t get through to the shop."))


## ---- Android's back, and being put in a pocket ----


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_WM_GO_BACK_REQUEST:
			if _busy:
				return
			if not _page or not _page.back():
				get_tree().quit()
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT:
			if OS.has_feature("mobile") and _page is PlayPage:
				(_page as PlayPage).pads.let_go()
				if what == NOTIFICATION_APPLICATION_PAUSED:
					pause()
