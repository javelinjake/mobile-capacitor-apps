extends Node
## Joins it all up: the garden, the ride, the hole, the screens and the saves. What's true about the hole is in
## rules/, how it feels is in dig/, and what it looks like is in screens/.

enum At { GARDEN, DOWN, HOLE, UP }

const SAVE_EVERY := 45.0

var settings := Settings.new()
var keeper := Keeper.new()
var game: Game
var at := At.GARDEN
var hole: Hole
var garden := GardenView.new()
var sounds := Sounds.new(settings)
var haptics := Haptics.new(settings)
var quality := Quality.new()
var layer := CanvasLayer.new()
var wipe := Wipe.new()
var guide: Guide
var thumb := Thumb.new(settings)
var hearing := Hearing.new(sounds)
var pages := Pages.new(settings, sounds, haptics)

var _garden_screen: GardenScreen
var _dig_screen: DigScreen
var _room: RoomSheet
var _since_save := 0.0
var _daves_news := ""
var _busy := false


func _ready() -> void:
	get_tree().auto_accept_quit = false
	settings.open()
	for each: Node in [sounds, garden, quality, layer]:
		add_child(each)
	layer.add_child(pages)
	layer.add_child(wipe)
	pages.go_down.connect(_go_down)
	pages.bought.connect(func() -> void:
		garden.open(game)
		save())
	pages.closed.connect(func() -> void:
		if _garden_screen:
			_garden_screen.refresh())
	pages.start_again.connect(func() -> void:
		keeper.forget()
		open({}))
	settings.changed.connect(_wear_settings)
	_wear_settings()
	open(keeper.open())


## Start from a save, or from nothing.
func open(kept: Dictionary) -> void:
	game = Game.from_save(kept.game) if kept.has("game") else Game.new(randi() % 1000000 + 1)
	guide = Guide.new(game)
	if hole:
		hole.free()
	hole = Hole.new()
	hole.visible = false
	add_child(hole)
	move_child(hole, 1)
	thumb.hole = hole
	if kept.has("ground"):
		hole.ground.from_save(kept.ground)
		hole.rope.line = kept.rope
	_connect_hole()
	_wear_settings()
	var now := _now()
	if game.last_seen > 0:
		game.dave.away(game.deepest, now - game.last_seen)
	game.last_seen = now
	game.look_at_notices(now)
	_go_to_garden()
	if not kept.has("game"):
		_title()


func _connect_hole() -> void:
	hole.found.connect(_on_found)
	hole.full.connect(_on_full)
	hole.said.connect(func(what: String) -> void:
		sounds.play("oof", -9.0)
		_dig_screen.float_up(what, hole.view.unproject_position(hole.man.position + Vector3(0, 1.9, 0))))
	hole.rooms.opened.connect(_on_room)
	hole.deeper.connect(_on_deeper)
	hole.at_top.connect(_on_top)
	hole.at_bottom.connect(_on_bottom)
	hole.bit.connect(func(kind: int, _spot: Vector3) -> void:
		sounds.dig(kind)
		haptics.dig(kind)
		if hole.spadefuls % 3 == 0:
			sounds.play("patter", -17.0, randf_range(0.9, 1.1)))
	hole.stepped.connect(func(_kind: int) -> void: sounds.play("step", -19.0, randf_range(0.92, 1.08)))
	hole.landed.connect(func(drop: float) -> void:
		sounds.play("land", clampf(-17.0 + drop * 2.0, -17.0, -6.0))
		haptics.land(drop))
	hole.things.showed.connect(func(it: Garden.Buried) -> void: guide.saw(it.id))


static func _now() -> int:
	return int(Time.get_unix_time_from_system())


func _wear_settings() -> void:
	quality.show_numbers(settings.on.numbers)
	if hole:
		hole.view.shaking = settings.on.shake
		if not settings.on.eyes and hole.view.eyes:
			_set_eyes(false)


func save() -> void:
	_since_save = 0.0
	game.last_seen = _now()
	keeper.save({"game": game.to_save(), "ground": hole.ground.to_save(), "rope": hole.rope.line})


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST:
			if game:
				save()
				sounds.pause(true)
				_let_go()
			if what == NOTIFICATION_WM_CLOSE_REQUEST:
				get_tree().quit()
		NOTIFICATION_APPLICATION_RESUMED:
			if game:
				sounds.pause(false)
				_welcome_back()
		NOTIFICATION_WM_GO_BACK_REQUEST:
			_go_back()


## Away long enough for Dave to have got on with it.
func _welcome_back() -> void:
	var now := _now()
	if now - game.last_seen > 600:
		game.dave.away(game.deepest, now - game.last_seen)
		game.look_at_notices(now)
		if at == At.GARDEN:
			_dave_says(true)
	game.last_seen = now


## Android's back button.
func _go_back() -> void:
	if pages.page:
		pages.close()
	elif at == At.HOLE and not _busy:
		_ride_up()
	elif at == At.GARDEN:
		save()
		get_tree().quit()


# The garden

func _go_to_garden() -> void:
	at = At.GARDEN
	hole.visible = false
	hole.process_mode = Node.PROCESS_MODE_DISABLED
	garden.visible = true
	garden.camera.make_current()
	garden.open(game)
	if _dig_screen:
		_dig_screen.queue_free()
		_dig_screen = null
	_show_garden_screen()
	sounds.want("garden", -13.0)
	sounds.want("underground", -80.0)
	sounds.want("winch", -80.0)
	sounds.want("humming", -80.0)
	_dave_says()


func _show_garden_screen() -> void:
	if _garden_screen:
		_garden_screen.queue_free()
	_garden_screen = GardenScreen.new()
	_dress(_garden_screen)
	_garden_screen.game = game
	_garden_screen.now = _now()
	_garden_screen.showing.connect(garden.show_find)
	_garden_screen.sold.connect(func(much: int) -> void:
		sounds.play("till" if much > 40 else "coin", -8.0)
		haptics.buy()
		garden.cheer()
		garden.fill(game)
		save())
	_garden_screen.kept.connect(func(_id: String) -> void:
		sounds.play("first", -9.0)
		haptics.buy()
		garden.cheer()
		garden.fill(game)
		save())
	_garden_screen.down.connect(_go_down)
	_garden_screen.shed.connect(func() -> void: pages.shed(game, _now()))
	_garden_screen.shelf.connect(func() -> void: pages.shelf(game))
	_garden_screen.settings.connect(pages.change_settings)
	_put_on(_garden_screen)


func _dress(screen: Screen) -> void:
	screen.inset = Style.insets(get_viewport())
	screen.left_handed = settings.on.left


func _put_on(screen: Control) -> void:
	layer.add_child(screen)
	layer.move_child(pages, -1)
	layer.move_child(wipe, -1)


func _dave_says(back := false) -> void:
	var what := DaveTalk.pick(game, _daves_news)
	_daves_news = ""
	if what == "" or (back and not _garden_screen):
		return
	await get_tree().create_timer(0.7).timeout
	if at == At.GARDEN and _garden_screen:
		garden.say_hello()
		sounds.play("morning", -12.0)
		_garden_screen.bubble.say(what)


## The name, once, over the garden.
func _title() -> void:
	_garden_screen.visible = false
	var screen := TitleScreen.new()
	_dress(screen)
	_put_on(screen)
	screen.start.connect(func() -> void:
		sounds.play("buy")
		haptics.buy()
		screen.queue_free()
		_garden_screen.visible = true
		_go_down())


# Down and up

func _go_down() -> void:
	if _busy or at != At.GARDEN:
		return
	_busy = true
	sounds.play("wipe", -10.0)
	_garden_screen.bubble.hush()
	await wipe.close()
	garden.visible = false
	_garden_screen.queue_free()
	_garden_screen = null
	hole.visible = true
	hole.process_mode = Node.PROCESS_MODE_INHERIT
	hole.view.make_current()
	hole.open(game)
	at = At.DOWN
	_dig_screen = DigScreen.new()
	_dress(_dig_screen)
	_dig_screen.game = game
	_dig_screen.can_see = settings.on.eyes
	_dig_screen.up.connect(_ride_up)
	_dig_screen.skip.connect(func() -> void: hole.ride.skip())
	_dig_screen.eyes.connect(func() -> void: _set_eyes(not hole.view.eyes))
	_dig_screen.whole.connect(_open_whole)
	_dig_screen.listen.connect(_set_listening)
	_put_on(_dig_screen)
	_dig_screen.riding(true)
	hole.start_ride(false)
	sounds.want("garden", -30.0)
	sounds.want("underground", -15.0)
	sounds.want("winch", -15.0)
	await wipe.open()
	_busy = false


func _on_bottom() -> void:
	at = At.HOLE
	_dig_screen.riding(false)
	sounds.want("winch", -80.0)
	sounds.play("land", -14.0)


func _ride_up() -> void:
	if at != At.HOLE or _busy or _room or hole.busy:
		return
	_let_go()
	_set_eyes(false)
	_set_listening(false)
	at = At.UP
	sounds.play("tap", -14.0)
	haptics.tap()
	_dig_screen.riding(true)
	_dig_screen.no_hint()
	hole.start_ride(true)
	sounds.want("winch", -13.0)


func _on_top() -> void:
	_busy = true
	game.trips += 1
	sounds.play("wipe", -10.0)
	await wipe.close()
	if game.dave.hire(game.deepest):
		_daves_news = "digger"
	save()
	_go_to_garden()
	await wipe.open()
	_busy = false


# Down there

func _on_found(it: Game.Found, spot: Vector3) -> void:
	var fresh := not game.found.has(it.id) and not game.told.has(it.id)
	game.told[it.id] = 1
	haptics.loose()
	if it.broken:
		sounds.play("broke", -7.0)
		_dig_screen.float_up("Oh well", _on_screen(spot), Style.CREAM, 18)
	else:
		sounds.play("first" if fresh else "loose", -8.0)
	if fresh:
		_dig_screen.tell(Catalogue.title(it.id), Catalogue.line(it.id), it.id)
	else:
		_dig_screen.float_up(Catalogue.title(it.id), _on_screen(spot))
	await get_tree().create_timer(0.86).timeout
	sounds.play("tin", -11.0)


func _on_screen(spot: Vector3) -> Vector2:
	if hole.view.eyes or hole.view.is_position_behind(spot):
		return get_viewport().get_visible_rect().size * Vector2(0.5, 0.4)
	return hole.view.unproject_position(spot + Vector3(0, 0.4, 0))


func _on_full() -> void:
	sounds.play("full", -9.0)
	haptics.tap()
	_dig_screen.hint("Bucket's full. It'll stay in the wall till you're back.", 3.0)


func _on_deeper(metres: float) -> void:
	var words := Heights.passed(metres - 1.0, metres)
	if words != "" and not game.told.has("h%d" % Heights.place(metres)):
		game.told["h%d" % Heights.place(metres)] = 1
		sounds.play("deeper", -10.0)
		_dig_screen.tell("%d metres" % roundi(metres), words)


func _on_room(place: Rooms.Place) -> void:
	_let_go()
	_set_eyes(false)
	_set_listening(false)
	hole.busy = true
	hole.view.shake(0.22)
	sounds.play("through", -4.0)
	haptics.through()
	if place.id == "railway":
		sounds.play("train", -6.0)
	await get_tree().create_timer(2.0 if place.id == "railway" else 1.1).timeout
	_room = RoomSheet.new()
	_room.id = place.id
	_room.below = Style.insets(get_viewport()).y
	_room.answered.connect(_answer.bind(place))
	_dig_screen.foot(_room, 0, 0)
	Screen.slide_in(_room)
	if place.id == "dave":
		sounds.play("morning", -9.0)


func _answer(yes: bool, place: Rooms.Place) -> void:
	_room.queue_free()
	_room = null
	hole.busy = false
	haptics.tap()
	if yes:
		var monday: bool = Time.get_datetime_dict_from_system().weekday == Time.WEEKDAY_MONDAY
		var got := RoomTalk.say_yes(place.id, game, monday)
		if got.sound != "":
			sounds.play(got.sound, -7.0)
		if got.money > 0:
			sounds.play("till", -9.0)
		hole.fill_pail()
		_dig_screen.tell(got.says, "", "", 5.0)
	else:
		var says := RoomTalk.say_no(place.id)
		if says != "":
			_dig_screen.tell(says, "", "", 2.6)


func _set_eyes(on: bool) -> void:
	if hole.view.eyes == on:
		return
	hole.set_eyes(on)
	if _dig_screen:
		_dig_screen.seeing(on)
		if on:
			_dig_screen.hint("Drag to look about. Hold still to dig.", 4.0)


func _set_listening(on: bool) -> void:
	if hole.listening == on:
		return
	hole.listening = on
	if on:
		_let_go()
	_dig_screen.hearing(on)
	if not on:
		sounds.want("humming", -80.0)
		_dig_screen.no_hint()


func _open_whole() -> void:
	_let_go()
	pages.whole(game, hole.ground)


# Every frame

func _process(delta: float) -> void:
	delta = minf(delta, 0.05)
	Lamplight.tell("clock", fmod(Time.get_ticks_msec() * 0.001, 1000.0))
	if at == At.GARDEN:
		garden.update(delta)
		if _garden_screen:
			_garden_screen.bubble.point_at(garden.over(garden.dave))
		return
	if not pages.page:
		thumb.hold(delta)
		hole.update(delta)
	if _dig_screen:
		_dig_screen.update(delta, game.room_left() == 0)
		if at == At.HOLE and not pages.page and not _room:
			guide.watch(delta, hole, _dig_screen)
	if at == At.UP or at == At.DOWN:
		sounds.want("garden", -13.0 - clampf(-hole.walker.at.y, 0.0, 30.0) * 1.2)
	if hole.listening:
		_dig_screen.hint(hearing.listen(delta, game, hole.walker.at), 1.0)
	_since_save += delta
	if _since_save > SAVE_EVERY and at == At.HOLE:
		save()


func _unhandled_input(event: InputEvent) -> void:
	if at == At.DOWN and event is InputEventScreenTouch and event.pressed and not _busy:
		hole.ride.skip()
	if at != At.HOLE or pages.page or _room or _busy:
		return
	if event is InputEventScreenTouch and event.pressed:
		_set_listening(false)
	thumb.handle(event)


func _let_go() -> void:
	thumb.let_go()
