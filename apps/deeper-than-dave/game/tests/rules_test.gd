extends Check
## Money, the bucket, the shelf, Dave and the noticeboard.


func test_bucket_holds_two_and_then_two_more() -> void:
	var game := Game.new(1)
	same(game.holds(), 2, "at the start")
	same(game.room_left(), 2, "room")
	game.take(0, "teapot", 2.0)
	game.take(1, "teapot", 3.0)
	same(game.room_left(), 0, "room when it's full")
	game.money = 14
	yes(game.buy("bucket"), "can buy a bucket for £14")
	same(game.holds(), 4, "after one upgrade")
	same(game.money, 0, "money")


func test_selling() -> void:
	var game := Game.new(1)
	var whole := game.take(0, "teapot", 10.0)
	var broken := game.take(1, "teapot", 10.0, true)
	near(game.worth(broken, 0), game.worth(whole, 0) * 0.5, 1.0, "half price for one with a hole in")
	yes(not game.can_keep(broken), "can't keep a broken one")
	var pays := game.worth(whole, 0)
	same(game.sell(whole, 0), pays, "sold for what it's worth")
	same(game.sell(whole, 0), 0, "can't sell it twice")
	same(game.money, pays, "money")


func test_shelf_takes_one_of_each() -> void:
	var game := Game.new(1)
	var one := game.take(0, "teapot", 4.0)
	var two := game.take(1, "teapot", 5.0)
	yes(game.keep(one), "keeps the first")
	yes(not game.keep(two), "but not the second")
	same(game.found.size(), 1, "found")
	same(game.bucket.size(), 1, "the other's still in the bucket")


func test_deeper_finds_pay_more() -> void:
	var game := Game.new(1)
	var last := 0
	for deep: float in [1.0, 20.0, 60.0, 200.0, 600.0]:
		var pays := game.worth(Game.Found.new("teapot", deep), 0)
		yes(pays > last, "a teapot from %d m pays more than one from higher up" % deep)
		last = pays


func test_notice_pays_double() -> void:
	var game := Game.new(1)
	game.deepest = 30.0
	game.trips = 6
	var now := 1_800_000_000
	game.look_at_notices(now)
	if game.notice == "":
		game.look_at_notices(now + 86400 * 3)
		now += 86400 * 3
	yes(game.notice != "", "there's something on the board")
	for row: Array in Catalogue.ALL:
		if Catalogue.family(row[0]) == game.notice:
			var it := Game.Found.new(row[0], 20.0)
			near(game.worth(it, now), game.worth(it, now + 86400 * 90) * 2.0, 1.0, "%s pays double" % row[0])


func test_ride_is_never_long() -> void:
	near(Config.ride_time(0, 0.0), 4.0, 0.01, "the first one")
	for winch in 30:
		for deep: float in [0.0, 10.0, 100.0, 1000.0, 12000.0]:
			var takes := Config.ride_time(winch, deep)
			yes(takes <= 20.0 and takes > 0.5, "%d m with winch %d takes %.1f s" % [deep, winch, takes])


func test_dave_is_about_level() -> void:
	var game := Game.new(1)
	var passes := 0
	var was := true
	var deep := 0.0
	while deep < 1000.0:
		deep += 0.1
		game.dave.dig(deep, 2.5)
		if deep >= Config.DIGGER_AT:
			game.dave.hire(deep)
		var ahead := game.dave.ahead(deep) > 0.0
		if ahead != was and deep < 50.0:
			passes += 1
		was = ahead
		if deep > 60.0:
			yes(absf(game.dave.ahead(deep)) < deep * 0.17 + 4.0, "Dave's at %.0f when you're at %.0f" % [game.dave.deep, deep])
	yes(passes >= 3, "you pass each other a few times before 50 m (%d)" % passes)


func test_dave_has_his_tea() -> void:
	var dave := Dave.new()
	dave.deep = 20.0
	dave.away(20.0, 86400 * 30)
	yes(dave.deep - 20.0 <= 3.41, "a month away and he's only done %.1f m" % (dave.deep - 20.0))
	yes(dave.did > 2.5, "he's got something to say about it")
	var was := dave.deep
	dave.away(20.0, 60)
	same(dave.deep, was, "a minute away is nothing")


func test_something_to_say_about_every_depth() -> void:
	for deep in range(1, 13000, 7):
		yes(Heights.caption(deep) != "", "%d m" % deep)


func test_every_room_has_words() -> void:
	for n in 40:
		var place := Rooms.at(n)
		var game := Game.new(3)
		game.deepest = -place.middle.y
		game.take(0, "teapot", 5.0)
		yes(RoomTalk.ALL.has(place.id), place.id)
		for monday: bool in [true, false]:
			var got := RoomTalk.say_yes(place.id, game, monday)
			yes(got.says != "" and not got.says.contains("%"), "%s says '%s'" % [place.id, got.says])
		same(game.bucket.size(), 1, "still one thing in the bucket after %s" % place.id)
