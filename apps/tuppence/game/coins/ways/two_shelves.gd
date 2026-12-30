class_name TwoShelves
extends Way
## The Big Tuppence. The shelf's in two halves, and one goes out as the other comes back. A coin that lands
## when its half is right out drops in behind the pile and shoves it along, so each side of the frame lights
## up when that's what a coin dropped now would do. Get it right and the coin's worth double.


func prepare(machine: CoinMachine) -> void:
	machine.how_many_shelves = 2


## How far out a side's shelf will be when a coin dropped now gets there, from 0 to 1.
func out_when_it_lands(side: int) -> float:
	var machine := table.machine
	var shelf := machine.works.shelves[side]
	return Works.reach(machine.clock + shelf.ahead + machine.rate() * Config.COMES_DOWN_IN, 1.0)


## Whether it's this side's moment. 0 is the left and 1 is the right.
func is_moment(side: int) -> bool:
	return out_when_it_lands(side) > 1.0 - Config.MOMENT * trick(1.0)


func dropped(coin: Coin, x: float) -> void:
	if coin.by_dad or not is_moment(0 if x < 0.0 else 1):
		return
	coin.done = true
	coin.worth *= pays(Config.ON_TIME_PAYS)
	happened.emit(&"on_time", coin.now.origin)
