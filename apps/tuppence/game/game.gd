class_name Game
extends Node3D
## Runs the whole thing: joins the machine, the pictures, the screens and the sound, takes the taps,
## and saves. The rules are in rules/ and the coins are in coins/; nothing here decides what anything costs.

enum Scene { TITLE, PLAYING, BREAKING, OVER }

const SAVE_EVERY := 5.0
## The machine shakes itself to bits for this long.
const BREAK_TIME := 2.6

var settings := Settings.new()
var play: Play
var table: Table
var stage: Stage
var hud := Hud.new()
var sounds: Sounds
var haptics: Haptics
var quality := Quality.new()

var _random := RandomNumberGenerator.new()
var _pages := CanvasLayer.new()
var _title: Title
var _settings_page: SettingsPage
var _prize_page := PrizePage.new()
var _end := EndCard.new()
var _scene := Scene.TITLE
var _save_in := SAVE_EVERY
var _breaking_for := 0.0
## What came out when it broke.
var _swept := 0.0
var _swept_coins := 0
var _holding := {}
var _hold_wait := 0.0
var _hold_offered := false


func _ready() -> void:
	_random.randomize()
	_open_save()
	table = Table.new(play, _random)
	add_child(table)
	stage = Stage.new(table.machine)
	add_child(stage)
	stage.show_upgrades(play)
	sounds = Sounds.new(settings)
	add_child(sounds)
	haptics = Haptics.new(settings)
	add_child(hud)
	hud.money.skip_count(play.money)
	_add_pages()
	add_child(quality)
	_join_up()
	_apply_settings()
	_set_running(false)
	_title.show_play(play)


func _open_save() -> void:
	var save := Store.read()
	if save.get("settings") is Dictionary:
		settings.from_save(save.settings)
	elif DisplayServer.has_feature(DisplayServer.FEATURE_ACCESSIBILITY_SCREEN_READER) and DisplayServer.accessibility_should_reduce_animation() == 1:
		settings.be_calm()
	play = Play.new(_random)
	if save.get("play") is Dictionary:
		play.from_save(save.play)
	# A broken machine stays broken: opening the game again starts a new one.
	if play.is_broken():
		play = Play.new(_random)


func _add_pages() -> void:
	_pages.layer = 10
	add_child(_pages)
	_title = Title.new(settings)
	_settings_page = SettingsPage.new(settings)
	for page: Control in [_end, _title, _prize_page, _settings_page]:
		_pages.add_child(page)
	_title.play_asked.connect(_start)
	_end.again_asked.connect(_start_again)
	_settings_page.start_again_asked.connect(_start_again)
	_settings_page.changed.connect(func() -> void:
		_apply_settings()
		_save()
	)
	hud.money.settings_asked.connect(func() -> void:
		sounds.once("tap", -10.0)
		_settings_page.open()
	)
	hud.money.prizes_asked.connect(func() -> void:
		sounds.once("tap", -10.0)
		_prize_page.show_play(play)
		_prize_page.open()
	)


func _join_up() -> void:
	table.machine.coin_landed.connect(sounds.knock)
	table.dropped.connect(func(_coin: Coin, by_dad: bool) -> void:
		if by_dad:
			sounds.once("slot", -17.0, 0.9)
	)
	table.won.connect(_on_won)
	table.pulled.connect(func() -> void:
		sounds.once("magnet", -9.0)
		haptics.pull()
		stage.pull()
	)
	table.prize_arrived.connect(func(coin: Coin) -> void:
		sounds.once("quack", -11.0, 1.15)
		hud.pops.say(stage.on_screen(coin.now.origin) + Vector2(0, -30), Prizes.ALL[coin.prize].name)
	)
	table.big_fall_started.connect(func() -> void:
		sounds.once("big_fall", -6.0)
		haptics.big_fall()
		stage.eye.shake = maxf(stage.eye.shake, 0.75)
		stage.bulbs.mood = Bulbs.Mood.WINNING
	)
	table.big_fall_ended.connect(func(coins: int, pence: float) -> void:
		if _scene == Scene.PLAYING:
			hud.pops.big_fall_over(coins, pence)
			stage.bulbs.mood = Bulbs.Mood.IDLE
	)
	hud.wanted.connect(_buy)
	hud.hold_accepted.connect(func() -> void:
		settings.hold_to_drop = true
		settings.told.emit()
		_save()
	)


func _start() -> void:
	sounds.once("buy", -8.0)
	_set_running(true)
	_scene = Scene.PLAYING
	hud.hint(play.dropped == 0)


func _set_running(running: bool) -> void:
	table.process_mode = Node.PROCESS_MODE_INHERIT if running else Node.PROCESS_MODE_DISABLED
	PhysicsServer3D.set_active(running)


func _apply_settings() -> void:
	stage.eye.allow_shake = settings.shake
	stage.bulbs.calm = settings.calm_lights
	quality.show_numbers(settings.show_frames)
	table.pays_times = 5.0 if settings.earn_faster else 1.0


func _buy(id: StringName) -> void:
	if _scene != Scene.PLAYING:
		return
	if not table.buy(id):
		sounds.once("empty", -14.0)
		return
	haptics.buy()
	stage.show_upgrades(play)
	if play.is_broken():
		_break()
	else:
		sounds.once("buy", -5.0)
	_save()


func _on_won(coin: Coin, first: bool) -> void:
	# The last few drop out behind the end card. Nobody's counting by then.
	if _scene == Scene.OVER:
		return
	var paid := coin.worth * table.pays_times
	if _scene == Scene.BREAKING:
		_swept += paid
		_swept_coins += 1
	var at := stage.on_screen(coin.now.origin)
	sounds.win(coin)
	hud.pops.coin_won(at, paid, coin.kind)
	if _scene == Scene.BREAKING:
		hud.pops.big_fall(_swept_coins, _swept)
	elif table.fall.big:
		hud.pops.big_fall(table.fall.coins, table.fall.pence)
	else:
		haptics.win()
	if first:
		hud.pops.prize_won(at, "New! +1% for good")
		sounds.once("new_prize", -5.0)
	elif coin.kind == Tuning.Kind.PRIZE:
		hud.pops.prize_won(at, "+" + Money.say(paid))


# Taps. Every finger counts, so two thumbs can drop at once.
func _unhandled_input(event: InputEvent) -> void:
	if _scene != Scene.PLAYING or _settings_page.is_open() or _prize_page.is_open():
		return
	if event is InputEventScreenTouch:
		if event.pressed and stage.is_over_glass(event.position):
			_holding[event.index] = event.position
			_hold_wait = 0.45
			_drop(event.position)
		elif not event.pressed:
			_holding.erase(event.index)
	elif event is InputEventScreenDrag and _holding.has(event.index):
		_holding[event.index] = event.position


func _drop(tap: Vector2) -> void:
	if table.drop_at(stage.aim(tap)):
		sounds.once("slot", -11.0, randf_range(0.95, 1.06))
		haptics.drop()
		hud.hint(false)
	else:
		hud.ready_row.refuse()
		sounds.once("empty", -15.0)


func _keep_dropping(delta: float) -> void:
	if not settings.hold_to_drop or _holding.is_empty() or _scene != Scene.PLAYING:
		return
	_hold_wait -= delta
	if _hold_wait <= 0.0:
		_hold_wait += 1.0 / Config.HOLD_RATE
		for finger: int in _holding:
			if play.ready >= 1.0:
				_drop(_holding[finger])


func _break() -> void:
	_scene = Scene.BREAKING
	_breaking_for = 0.0
	_holding.clear()
	hud.leave()
	sounds.once("spill", -2.0)
	haptics.spill()
	stage.bulbs.mood = Bulbs.Mood.FAILING
	stage.third_shelf()
	table.spill()


func _process(delta: float) -> void:
	_keep_dropping(delta)
	if _scene == Scene.BREAKING:
		_fall_apart(delta)
	stage.fit(hud.machine_top(), hud.shop_high())
	var lip := stage.on_screen(stage.lip)
	hud.lay_out(play, lip, stage.on_screen(stage.lip_foot).y, stage.scale_on_screen(), delta)
	stage.dad.show_coming(play.dad_is_coming() if _scene == Scene.PLAYING else 0.0, table.dad_aims_at)
	sounds.tick(delta, absf(table.machine.shelf_now - table.machine.shelf_before) * 60.0, _scene == Scene.PLAYING)
	if _scene != Scene.PLAYING:
		return
	if not _hold_offered and not settings.hold_to_drop and play.seconds > Config.OFFER_HOLD_AFTER:
		_hold_offered = true
		hud.offer_hold()
	_save_in -= delta
	if _save_in <= 0.0:
		_save()


func _fall_apart(delta: float) -> void:
	_breaking_for += delta
	stage.eye.shake = maxf(stage.eye.shake, 0.95 if _breaking_for < BREAK_TIME else 0.0)
	var flicker := 1.0 if settings.calm_lights or sin(_breaking_for * 47.0) * sin(_breaking_for * 19.0) > -0.25 else 0.55
	stage.set_house_light(flicker)
	if _breaking_for >= BREAK_TIME:
		_scene = Scene.OVER
		table.stop()
		stage.set_house_light(0.62)
		stage.out_of_order()
		hud.pops.big_fall_over(_swept_coins, _swept, 0.7)
		sounds.once("power_down", -6.0)
		_end.show_play(play, _swept, quality.report())
		get_tree().create_timer(0.9).timeout.connect(func() -> void: sounds.once("tada", -8.0))
		_save()



func _save() -> void:
	_save_in = SAVE_EVERY
	Store.write({"play": play.to_save(), "settings": settings.to_save()})


func _start_again() -> void:
	Store.write({"settings": settings.to_save()})
	PhysicsServer3D.set_active(true)
	get_tree().reload_current_scene()


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST:
			if play and _scene != Scene.TITLE:
				_save()
			if sounds:
				sounds.pause(true)
		NOTIFICATION_APPLICATION_RESUMED:
			if sounds:
				sounds.pause(false)
		NOTIFICATION_WM_GO_BACK_REQUEST:
			if _settings_page.is_open():
				_settings_page.close()
			elif _prize_page.is_open():
				_prize_page.close()
			else:
				_save()
				get_tree().quit()
