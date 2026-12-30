class_name Game
extends Node3D
## Runs the whole thing: joins the machine, the pictures, the screens and the sound, takes the taps, moves
## you from one machine to the next, and saves. The rules are in rules/ and the coins are in coins/;
## nothing here decides what anything costs. What each happening looks and sounds like is in reactions.gd.

enum Scene { HOME, PLAYING, BREAKING, OVER, FINALE }

const SAVE_EVERY := 5.0
const BREAK_SOUNDS: Array[String] = ["spill", "dark", "flood", "gravity", "spill", "runaway"]

var settings := Settings.new()
var play: Play
var table: Table
var stage: Stage
var hud: Hud
var pages: Pages
var sounds: Sounds
var haptics: Haptics
var quality := Quality.new()
var reactions: Reactions
var fingers: Fingers
var camera: Camera

var _random := RandomNumberGenerator.new()
var _scene := Scene.HOME
var _save_in := SAVE_EVERY
## What came out when it broke.
var _swept := 0.0
var _swept_coins := 0
var _hold_offered := false
## What Dad made while you were out, how long that was, and the save it was worked out from. That save is
## kept until he's been paid, so closing the game again doesn't lose it.
var _minded := 0.0
var _away_for := 0.0
var _left_behind := {}


func _ready() -> void:
	_random.randomize()
	_open_save()
	Style.wear(play.machine)
	table = Table.new(play, _random)
	add_child(table)
	stage = Stage.new(table)
	add_child(stage)
	stage.show_upgrades(play)
	sounds = Sounds.new(settings)
	add_child(sounds)
	haptics = Haptics.new(settings)
	hud = Hud.new()
	add_child(hud)
	hud.begin(play)
	pages = Pages.new(play, settings)
	add_child(pages)
	add_child(quality)
	reactions = Reactions.new(table, stage, hud, sounds, haptics, _random)
	fingers = Fingers.new(stage, table, settings)
	add_child(fingers)
	camera = Camera.new(table, stage, sounds)
	add_child(camera)
	_join_up()
	_apply_settings()
	_set_running(false)
	if Route.straight_in:
		pages.home.visible = false
		pages.curtain.show_machine(play.machine)
		_start()
	else:
		pages.home.show_play(play)
		if Route.to_arcade:
			pages.open_arcade(true)
	Route.straight_in = false
	Route.to_arcade = false
	Route.set_out(self)


func _open_save() -> void:
	var save := Store.read()
	if save.get("settings") is Dictionary:
		settings.from_save(save.settings)
	elif DisplayServer.has_feature(DisplayServer.FEATURE_ACCESSIBILITY_SCREEN_READER) and DisplayServer.accessibility_should_reduce_animation() == 1:
		settings.be_calm()
	play = Play.new(_random)
	if save.get("play") is Dictionary:
		SaveGame.open(play, save.play)
		_see_what_dad_made(save.play)


func _see_what_dad_made(save: Dictionary) -> void:
	var now := Time.get_unix_time_from_system()
	var pence := SaveGame.away_pay(play, save, now)
	if pence >= 1.0:
		_minded = pence
		_away_for = now - float(save.left_at)
		_left_behind = save


func _join_up() -> void:
	var tap := func() -> void: sounds.once("tap", -10.0)
	pages.page_opened.connect(tap)
	pages.home.play_asked.connect(_play_pressed)
	pages.end.onward_asked.connect(_onward)
	pages.next_door.opened.connect(func() -> void:
		play.paid = true
		_onward()
	)
	pages.away.taken.connect(_take_away_pay)
	pages.finale.last_drop.connect(_last_drop)
	pages.finale.home_asked.connect(_go_to_arcade)
	pages.end.stay_asked.connect(func() -> void: _visit(play.machine))
	pages.arcade.machine_asked.connect(_visit)
	pages.arcade.stall_asked.connect(func(number: int) -> void: _leave_for(Route.STALLS[number]))
	pages.arcade.rattle_asked.connect(func() -> void: _leave_for(Route.RATTLE))
	pages.fifty_asked.connect(func() -> void: _leave_for(Route.FIFTY))
	pages.scratch.done.connect(_scratched)
	pages.prizes.stood.connect(_stood)
	pages.photo.closed.connect(func() -> void: _set_running(_scene == Scene.PLAYING))
	camera.took.connect(hud.show_photo)
	camera.posing.connect(hud.pose)
	hud.photo_asked.connect(_show_photo)
	hud.shop.another_asked.connect(pages.open_arcade)
	hud.shop.fresh_asked.connect(func() -> void:
		play.start_machine(play.machine)
		_next_machine()
	)
	fingers.tapped.connect(_drop)
	fingers.gull_tapped.connect(table.extras.shoo)
	pages.settings_page.start_again_asked.connect(_start_again)
	pages.settings_page.machine_asked.connect(_jump_to)
	pages.settings_page.nudge_asked.connect(_nudge)
	pages.settings_page.changed.connect(func() -> void:
		_apply_settings()
		_save()
	)
	hud.money.settings_asked.connect(pages.open_settings)
	hud.money.prizes_asked.connect(pages.open_prizes)
	hud.wanted.connect(_buy)
	hud.party_asked.connect(_party)
	hud.bang_asked.connect(_bang)
	hud.dare.accepted.connect(func() -> void:
		if table.extras.dares.accept():
			sounds.once("buy", -9.0)
			haptics.buy()
	)
	hud.hold_accepted.connect(func() -> void:
		settings.hold_to_drop = true
		settings.told.emit()
		_save()
	)
	table.won.connect(_on_won)


# From one machine to the next.

func _play_pressed() -> void:
	if play.is_finished() or play.is_broken() and play.machine == Play.GHOST:
		pages.open_arcade()
	elif play.is_broken():
		_onward()
	else:
		pages.home.go()
		_start()


func _start() -> void:
	sounds.once("buy", -8.0)
	_set_running(true)
	_scene = Scene.PLAYING
	hud.hint(play.seconds_here < 1.0 and not play.mended)
	if not play.lucky.asked:
		_set_running(false)
		pages.scratch.ask()
	if _minded > 0.0:
		pages.away.show_pay(play, _minded, _away_for)


## The 2p's been scratched, or handed to Dad to do.
func _scratched(lines: Array[PackedVector2Array]) -> void:
	play.lucky.scratches = lines
	play.lucky.asked = true
	stage.coins.scratch(play.lucky)
	hud.ready_row.lucky = LuckyCoin.small(play.lucky)
	sounds.once("new_prize", -9.0)
	_set_running(true)
	_save()


## Next door: through the page that opens the other four, the first time, and past a side stall when it's
## somewhere new. Anywhere you've already been, it's back to the arcade to choose.
func _onward() -> void:
	if play.needs_unlocking():
		pages.open_next_door()
	elif play.machine < Play.LAST and play.is_new_next_door():
		Route.next_door = true
		_leave_for(Route.stall_after(play.machine))
	else:
		_go_to_arcade()


## Any machine that's open, just as you left it.
func _visit(number: int) -> void:
	if number == play.machine and _scene == Scene.PLAYING:
		# You're stood at it.
		pages.arcade.close()
	elif play.visit(number):
		_next_machine()


func _next_machine() -> void:
	_minded = 0.0
	Route.straight_in = true
	_begin_again()


func _go_to_arcade() -> void:
	Route.to_arcade = true
	_begin_again()


## Off to something that isn't a machine.
func _leave_for(scene: String) -> void:
	_leave()
	Route.go(self, scene)


## Saves and loads everything afresh, with whichever machine `play` is on now.
func _begin_again() -> void:
	_leave()
	Route.go(self, Route.GAME)


func _leave() -> void:
	_save()
	# So nothing left over from this machine writes over that on its way out.
	set_process(false)
	_scene = Scene.OVER
	fingers.listening = false


## Everything goes: the machines, the prizes and the initials.
func _start_again() -> void:
	play = Play.new(_random)
	_next_machine()


## For playtests.
func _jump_to(number: int) -> void:
	play.paid = true
	for before in number:
		if before not in play.broken:
			play.broken.append(before)
			play.others[before] = SaveGame.all_mended(before)
	play.others.erase(number)
	play.others.erase(play.machine)
	play.start_machine(number)
	_next_machine()


## For playtests: makes something happen now rather than when it's due.
func _nudge(what: String) -> void:
	pages.settings_page.close()
	match what:
		"party":
			while play.owned.size() < Config.PARTY_AT:
				table.give(play.offers()[0].id)
			play.charge = play.party_takes()
		"gull":
			table.extras.gull.hurry()
		"dare":
			table.extras.dares.hurry()
		"last":
			for upgrade: Dictionary in play.upgrades().slice(0, -1):
				table.give(upgrade.id)
			play.money = maxf(play.money, play.last_upgrade().cost)
		"prizes":
			for prize in Prizes.how_many():
				play.collect(prize)
		"photo":
			while camera.is_covered:
				await get_tree().process_frame
			table.best_fall.emit(maxi(play.best_fall, 5))
	stage.show_upgrades(play)


func _take_away_pay(pence: float) -> void:
	_minded = 0.0
	play.times_away += 1
	play.take(pence)
	sounds.once("tada", -8.0)
	haptics.big_fall()
	hud.pops.shout("+" + Money.say(pence), "Dad’s gone to put his feet up")
	_save()


func _set_running(running: bool) -> void:
	table.process_mode = Node.PROCESS_MODE_INHERIT if running else Node.PROCESS_MODE_DISABLED
	PhysicsServer3D.set_active(running)


func _apply_settings() -> void:
	stage.eye.allow_shake = settings.shake
	stage.bulbs.calm = settings.calm_lights
	stage.show_of.calm = settings.calm_lights
	quality.show_numbers(settings.show_frames)
	table.pays_times = 20.0 if settings.earn_faster else 1.0


# Things you do.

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


func _party() -> void:
	if _scene == Scene.PLAYING and not table.extras.start_party():
		sounds.once("empty", -14.0)


func _bang() -> void:
	if _scene == Scene.PLAYING and table.extras.bang() == Glass.Got.NOTHING:
		sounds.once("empty", -14.0)


func _on_won(coin: Coin, first: bool) -> void:
	# The last few drop out behind the end card. Nobody's counting by then.
	if _scene == Scene.PLAYING:
		reactions.coin_won(coin, first)
	elif _scene == Scene.BREAKING:
		_swept += coin.paid
		_swept_coins += 1
		sounds.win(coin)
		hud.pops.coin_won(stage.on_screen(coin.now.origin), coin.paid, coin.kind)
		if _swept_coins >= 5:
			hud.pops.big_fall(_swept_coins, _swept)


func _drop(tap: Vector2) -> void:
	if table.drop_at(stage.aim(tap)):
		sounds.once("slot", -11.0, randf_range(0.95, 1.06))
		haptics.drop()
		hud.hint(false)
	else:
		hud.ready_row.refuse()
		sounds.once("empty", -15.0)


## A prize has been stood on top, or taken down.
func _stood() -> void:
	table.apply()
	stage.show_upgrades(play)
	sounds.once("buy", -8.0)
	haptics.buy()
	_save()


## The machine waits while you look at the picture.
func _show_photo() -> void:
	_set_running(false)
	pages.photo.show_picture(camera.picture, camera.coins, play.machine)


# The end of a machine.

func _break() -> void:
	_scene = Scene.BREAKING
	fingers.let_go()
	hud.leave()
	hud.pops.is_breaking = true
	table.spill()
	# It knows when to leave.
	stage.gull.go(false)
	var kind := table.ending.kind
	sounds.once(BREAK_SOUNDS[kind], -2.0)
	haptics.spill(table.ending.lasts())
	stage.bulbs.mood = Bulbs.Mood.PARTY if kind == Ending.Kind.BOUGHT else Bulbs.Mood.FAILING
	if kind == Ending.Kind.SPILL:
		stage.third_shelf()


func _process(delta: float) -> void:
	fingers.listening = _scene == Scene.PLAYING and not pages.is_covering()
	camera.is_covered = pages.is_in_the_picture()
	if _scene == Scene.BREAKING:
		_fall_apart()
	stage.fit(hud.machine_top(), hud.shop_high())
	hud.lay_out(table, stage, delta)
	stage.dad.show_coming(play.dad_is_coming() if _scene == Scene.PLAYING and table.extras.glass.sulking <= 0.0 else 0.0, table.dad_aims_at)
	sounds.tick(delta, table.machine.works.how_fast(), _scene == Scene.PLAYING)
	reactions.calm_down()
	if _scene != Scene.PLAYING:
		return
	if not _hold_offered and not settings.hold_to_drop and play.seconds > Config.OFFER_HOLD_AFTER:
		_hold_offered = true
		hud.offer_hold()
	_save_in -= delta
	if _save_in <= 0.0:
		_save()


func _fall_apart() -> void:
	var ending := table.ending
	stage.eye.shake = maxf(stage.eye.shake, stage.show_of.shaking(ending))
	stage.set_house_light(stage.show_of.house_light(ending))
	if not ending.is_over():
		return
	table.stop()
	hud.pops.big_fall_over(_swept_coins, _swept, 0.7)
	if ending.kind == Ending.Kind.BOUGHT:
		_scene = Scene.FINALE
		stage.set_house_light(1.0)
		stage.bulbs.mood = Bulbs.Mood.IDLE
		pages.finale.begin(play)
	else:
		_scene = Scene.OVER
		stage.set_house_light(0.62)
		stage.out_of_order()
		sounds.once("power_down", -6.0)
		pages.end.show_play(play, _swept, quality.report())
	get_tree().create_timer(0.9).timeout.connect(func() -> void: sounds.once("tada", -8.0))
	_save()


func _last_drop() -> void:
	table.last_drop()
	sounds.once("slot", -6.0)
	haptics.drop()
	stage.bulbs.mood = Bulbs.Mood.OFF
	pages.finale.roll(play)


func _save() -> void:
	_save_in = SAVE_EVERY
	var kept := _left_behind if _minded > 0.0 else SaveGame.from(play, Time.get_unix_time_from_system())
	Store.write({"play": kept, "settings": settings.to_save()})


func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_WM_CLOSE_REQUEST:
			if play and _scene != Scene.HOME:
				_save()
			if sounds:
				sounds.pause(true)
		NOTIFICATION_APPLICATION_RESUMED:
			if sounds:
				sounds.pause(false)
			if play and _scene == Scene.PLAYING and _minded <= 0.0:
				_come_back()
		NOTIFICATION_WM_GO_BACK_REQUEST:
			if pages and not pages.go_back():
				_save()
				get_tree().quit()


## Back from a long time in a pocket: Dad was there.
func _come_back() -> void:
	var save := Store.read()
	if save.get("play") is Dictionary:
		_see_what_dad_made(save.play)
	if _minded > 0.0:
		pages.away.show_pay(play, _minded, _away_for)
