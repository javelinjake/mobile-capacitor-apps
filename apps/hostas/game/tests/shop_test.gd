extends Check
## Buying the other twenty nights.

var _said: Array[Shop.Answer] = []


func _shop(game: Game) -> Shop:
	var shop := Shop.new()
	shop.answered.connect(func(what: Shop.Answer) -> void:
		_said.append(what)
		Shop.settle(game, what)
	)
	return shop


func test_may_is_free_and_the_rest_is_bought_once() -> void:
	var game := Game.new()
	game.start_again(1)
	yes(game.can_go_on(), "night one")
	game.summer.night = 10
	yes(not game.can_go_on(), "after the first show")
	_shop(game).buy()
	yes(game.can_go_on(), "once it's bought")


func test_buying_with_no_signal_changes_nothing_and_says_so() -> void:
	var game := Game.new()
	var shop := _shop(game)
	shop.mood = "no signal"
	shop.buy()
	same([_said, game.bought], [[Shop.Answer.NO_SIGNAL], false], "answer, and bought")


func test_saying_no_or_waiting_for_a_parent_buys_nothing_yet() -> void:
	var game := Game.new()
	var shop := _shop(game)
	for mood: String in ["no", "waiting"]:
		shop.mood = mood
		shop.buy()
		yes(not game.bought, mood)


func test_a_new_phone_gets_it_back() -> void:
	var game := Game.new()
	var shop := _shop(game)
	shop.restore()
	same([_said[-1], game.bought], [Shop.Answer.NOTHING_FOUND, false], "never bought")
	shop.paid = true
	shop.restore()
	same([_said[-1], game.bought], [Shop.Answer.FOUND, true], "bought on the old one")


func test_a_refund_takes_it_away_but_no_signal_doesnt() -> void:
	var game := Game.new()
	var shop := _shop(game)
	shop.buy()
	shop.paid = false
	shop.mood = "no signal"
	shop.check()
	yes(game.bought, "still there with no signal")
	shop.mood = "yes"
	shop.check()
	yes(not game.bought, "gone once the shop says so")
