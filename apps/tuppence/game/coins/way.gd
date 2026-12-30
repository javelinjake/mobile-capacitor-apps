class_name Way
extends RefCounted
## How a machine plays: the one thing you do on it that you don't do on the others. This one is Penny
## Falls, where there's nothing extra to do. The rest are in ways/, one each. A miss is always just an
## ordinary coin: nothing here can cost the player anything.

## Something worth a fuss, and where it was. What each looks and sounds like is in reactions.gd.
signal happened(what: StringName, at: Vector3)

var table: Table
var random: RandomNumberGenerator


## The way this machine plays, ready to go.
static func of(new_table: Table, new_random: RandomNumberGenerator) -> Way:
	var way: Way
	match Machines.ALL[new_table.play.machine].way:
		&"street":
			way = Street.new()
		&"chest":
			way = Buried.new()
		&"float":
			way = Floating.new()
		&"shelves":
			way = TwoShelves.new()
		&"train":
			way = Train.new()
		_:
			way = Way.new()
	way.table = new_table
	way.random = new_random
	way.prepare(new_table.machine)
	return way


## Before the machine is built.
func prepare(_machine: CoinMachine) -> void:
	pass


## The usual pile has just gone in.
func filled() -> void:
	pass


## Every step while the machine's being played.
func tick(_delta: float) -> void:
	pass


## Somebody has just let go of a coin, `x` from the middle.
func dropped(_coin: Coin, _x: float) -> void:
	pass


## Something has gone over the front, and been paid for.
func won(_coin: Coin) -> void:
	pass


## The machine's coming apart.
func stop() -> void:
	pass


## The machine's own upgrade, or `usual` before it's been bought.
func trick(usual: float) -> float:
	return maxf(table.play.setting("trick"), usual)


## What this trick pays, with whatever the prizes on top do for it.
func pays(times: float) -> float:
	return 1.0 + (times - 1.0) * table.play.power("way")
