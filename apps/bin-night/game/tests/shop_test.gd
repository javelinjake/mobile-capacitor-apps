extends Check
## Buying the other fifteen gardens.

var _said: Array[Shop.Answer] = []


func _shop(game: Game) -> Shop:
	var shop := Shop.new()
	shop.answered.connect(func(what: Shop.Answer) -> void:
		_said.append(what)
		Shop.settle(game, what))
	return shop


## Been through the first three.
func _three_in() -> Game:
	var game := Game.new()
	for place in 3:
		game.best[place] = 1
	return game


func test_three_are_free_and_the_rest_are_bought_once() -> void:
	var game := _three_in()
	same([0, 1, 2, 3, 17].map(game.is_for_sale), [false, false, false, true, true], "for sale")
	yes(not game.is_open(3), "number 8, before")
	_shop(game).buy()
	yes(game.is_open(3), "number 8, after")
	yes(not range(18).any(game.is_for_sale), "nothing's for sale any more")


func test_buying_with_no_signal_changes_nothing_and_says_so() -> void:
	var game := _three_in()
	var shop := _shop(game)
	shop.mood = "no signal"
	shop.buy()
	same([_said, game.bought], [[Shop.Answer.NO_SIGNAL], false], "answer, and bought")


func test_saying_no_or_waiting_for_a_parent_buys_nothing_yet() -> void:
	var game := _three_in()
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
	var game := _three_in()
	var shop := _shop(game)
	shop.buy()
	shop.paid = false
	shop.mood = "no signal"
	shop.check()
	yes(game.bought, "still there with no signal")
	shop.mood = "yes"
	shop.check()
	yes(not game.bought, "gone with a refund")
	same(game.best.slice(0, 3), [1, 1, 1], "and how you did stays")
