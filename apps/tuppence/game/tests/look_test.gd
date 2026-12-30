extends Check
## What's drawn, against what's really in the machine.


## A machine being played, drawn. Returns the table and the stage.
func _playing(seconds: float) -> Array:
	var random := seeded()
	var table := Table.new(play_with(), random)
	add_child(table)
	var stage := Stage.new(table)
	add_child(stage)
	for i in roundi(seconds):
		table.drop_at(random.randf_range(-4.0, 4.0))
		await wait(1.0)
	return [table, stage]


func _drawn_coins(stage: Stage) -> Array[MeshInstance3D]:
	var found: Array[MeshInstance3D] = []
	for piece in stage.coins.get_children():
		if piece is MeshInstance3D and piece.visible and piece.material_override == stage.coins.metal:
			found.append(piece)
	return found


func test_every_coin_is_drawn_where_it_is() -> void:
	# 1. Set up: a machine that's been played for six seconds, so some coins are in the air.
	var playing: Array = await _playing(6.0)
	var table: Table = playing[0]
	# 2. Do one thing: draw it.
	(playing[1] as Stage).coins._process(0.0)
	var drawn := _drawn_coins(playing[1])
	# 3. Check: one for each coin, no further from it than it can go in a step.
	same(drawn.size(), table.machine.coins.size(), "coins drawn")
	var furthest := 0.0
	for i in mini(drawn.size(), table.machine.coins.size()):
		var coin := table.machine.coins[i]
		furthest = maxf(furthest, drawn[i].position.distance_to(coin.now.origin) - coin.now.origin.distance_to(coin.before.origin))
	yes(furthest < 0.01, "one is drawn %.2f away from where it is" % furthest)


func test_nothing_is_drawn_in_a_batch() -> void:
	# 1. Set up: a machine being played. On some phones a batch (a MultiMesh) stays as it was first
	#    drawn, so the coins hung still while the game went on.
	var playing: Array = await _playing(1.0)
	# 2. Do one thing: look for batches.
	var batches: Array[Node] = (playing[1] as Stage).find_children("*", "MultiMeshInstance3D", true, false)
	# 3. Check: there are none.
	same(batches.size(), 0, "batches")


func test_each_coin_says_which_one_it_is() -> void:
	# 1. Set up: a machine that's been played for a few seconds.
	var playing: Array = await _playing(3.0)
	var table: Table = playing[0]
	# 2. Do one thing: draw it, and read each coin's thickness the way metal.gdshader does.
	(playing[1] as Stage).coins._process(0.0)
	var drawn := _drawn_coins(playing[1])
	var worst := 0.0
	var wrong_kind := 0
	for i in drawn.size():
		var tell := (drawn[i].basis.y.length() - 1.0) / CoinView.TELL
		if tell >= CoinView.TELL_FALLING:
			tell -= CoinView.TELL_FALLING
		wrong_kind += 1 if floori(tell) != table.machine.coins[i].kind else 0
		worst = maxf(worst, absf((fposmod(tell, 1.0) - 0.02) / 0.96 - table.machine.coins[i].luck))
	# 3. Check: it's the right kind, with its own number.
	same(drawn.size(), table.machine.coins.size(), "coins drawn")
	same(wrong_kind, 0, "coins of the wrong kind")
	yes(worst < 0.005, "a coin's number is out by %.4f" % worst)


func test_a_fortune_leaves_the_buttons_on_the_screen() -> void:
	# 1. Set up: the top of a small phone, with a prize won.
	var card := MoneyCard.new()
	add_child(card)
	var play := play_with([], 4)
	play.prizes.assign([Prizes.number(0, 0)])
	for pence: float in [14.0, 85000000.0, 9900000000.0]:
		play.money = pence
		play.takings.add(pence / 20.0)
		card.begin(play)
		# 2. Do one thing: show it, for long enough to be laid out.
		for i in 4:
			card.size = Vector2(500, MoneyCard.HIGH)
			card.show_play(play, 0.1)
			await get_tree().process_frame
		# 3. Check.
		yes(card.get_combined_minimum_size().x <= 500.0, "%s needs %d of 500" % [Money.say(pence), card.get_combined_minimum_size().x])
		yes(card._money.get_theme_font_size("font_size") >= 18, "%s is too small to read" % Money.say(pence))
	card.queue_free()


func test_pictures_on_the_machine_can_be_drawn_small() -> void:
	# 1. Set up: every picture that goes on something solid. See art/squeeze.py.
	var on_it: Array[String] = ["res://art/big/bag.png"]
	for number in Looks.ALL.size():
		for picture: String in ["cabinet.png", "props.png", "coins.png", "dad.png", "dad_empty.png"]:
			on_it.append(Looks.art(number, picture).resource_path)
	for path in on_it:
		# 2. Do one thing: read how it was packed.
		var packed := ConfigFile.new()
		same(packed.load(path + ".import"), OK, "reading %s.import" % path)
		# 3. Check: without smaller copies of itself it's a mess of specks. The coin faces are numbers for the
		#    light to use, and packed like a photo they come out stained.
		yes(packed.get_value("params", "mipmaps/generate", false), "%s has no smaller copies" % path)
		if path.ends_with("coins.png"):
			same(packed.get_value("params", "compress/mode", -1), 0, "%s, 0 is exact" % path)


func test_a_scene_is_in_its_place_before_its_first_picture() -> void:
	# 1. Set up: a phone's screen with the front page on it, and the card for a machine. Neither has had a frame.
	var phone := Control.new()
	phone.size = Vector2(540, 1140)
	add_child(phone)
	var home := Home.new(Settings.new())
	phone.add_child(home)
	home.show_play(play_with())
	var curtain := Curtain.new()
	phone.add_child(curtain)
	curtain.show_machine(0)
	# 2. Do one thing: set them out.
	Route.set_out(phone)
	# 3. Check: the panel's at the bottom with the picture above it, and the name's in the middle.
	yes(home._panel.position.y > 400.0, "the panel starts at %d of 1140" % home._panel.position.y)
	near(home._panel.position.y + home._panel.size.y, 1140.0, 2.0, "the bottom of the panel")
	near(curtain._name.position.x + curtain._name.size.x / 2.0, 270.0, 1.0, "the middle of the name")
	phone.queue_free()
	# The same for a table of coins, where every coin has to have made it onto the machine.
	var stall: Stall = (load("res://stalls/fifty_go.tscn") as PackedScene).instantiate()
	add_child(stall)
	var coins: CoinView = stall.find_children("*", "CoinView", true, false)[0]
	yes(coins._shown > 20, "%d coins showing" % coins._shown)
	for one in coins._drawn:
		yes(one.is_inside_tree(), "a coin that isn't on the machine")
	stall.queue_free()


func test_a_phone_that_stutters_still_gets_its_photo() -> void:
	# 1. Set up: a machine, and somebody with a camera.
	var table := Table.new(play_with([], 0), seeded())
	add_child(table)
	var stage := Stage.new(table)
	add_child(stage)
	var sounds := Sounds.new(Settings.new())
	add_child(sounds)
	var camera := Camera.new(table, stage, sounds)
	add_child(camera)
	var posed := [0]
	camera.posing.connect(func(on: bool) -> void: posed[0] += 1 if on else 0)
	# 2. Do one thing: the biggest fall yet, on a phone that stops dead for longer than the whole slow motion.
	table.best_fall.emit(12)
	await get_tree().process_frame
	OS.delay_msec(2200)
	var began := Time.get_ticks_msec()
	while camera._is_going and Time.get_ticks_msec() - began < 5000:
		await get_tree().process_frame
	# 3. Check: it was taken, once, and the game's back to its usual speed.
	same(posed[0], 1, "pictures taken")
	same(Engine.time_scale, 1.0, "speed afterwards")
	for part: Node in [camera, sounds, stage, table]:
		part.queue_free()


func test_a_photo_waits_for_whatever_is_over_the_machine() -> void:
	# 1. Set up: a machine being played, with nothing over it.
	var pages := Pages.new(play_with(), Settings.new())
	add_child(pages)
	pages.home.visible = false
	var clear := pages.is_in_the_picture()
	# 2. Do one thing: put the machine's name up, take it away, then open a page and close it.
	pages.curtain.show_machine(0)
	var named := pages.is_in_the_picture()
	pages.curtain.visible = false
	pages.open_prizes()
	pages.prizes.close()
	# 3. Check: a page is in the way until it's gone, even once it's been closed.
	same([clear, named, pages.is_covering(), pages.is_in_the_picture()], [false, true, false, true], "in the picture")
	pages.queue_free()
