class_name Play
extends RefCounted
## One game: which machine you're on, the money, the hopper, what's been bought and won, and the rules
## for all of it. It knows nothing about physics, drawing or sound. Everything it hands out is plain data.

## One coin the player, or Dad, is about to drop.
class Drop:
	var kind: Tuning.Kind
	## Fixed now, so polishing the coins later doesn't change what's already in the machine.
	var worth: float
	## How far from where they aimed, in coin widths.
	var aside: float
	var prize := -1

const DAD := &"dad"
const MAGNET := &"magnet"

## Its place in Machines.ALL. Everything down to `prizes` starts again on each one.
var machine := 0
var money := 0.0
## Coins ready to drop. They fill up by themselves and never cost anything.
var ready: float = Config.START.hopper
var owned: Array[StringName] = []
## Coins won towards the party piece, and seconds left of double pay.
var charge := 0.0
var doubled := 0.0
var seconds_here := 0.0
## The numbers of the prizes won so far, each once. They come with you.
var prizes: Array[int] = []
## The other four machines have been opened.
var paid := false
## How many times Dad has minded the machine, so he doesn't say the same thing twice running.
var times_away := 0

var seconds := 0.0
var dropped := 0
var won := 0
var most_at_once := 0
var takings := Takings.new()

var _random: RandomNumberGenerator
var _dad_waits := 0.0
var _magnet_waits := Config.MAGNET_EVERY
var _since_prize := 0


func _init(random: RandomNumberGenerator) -> void:
	_random = random


func about() -> Dictionary:
	return Machines.ALL[machine]


func upgrades() -> Array:
	return about().upgrades


## What a setting is now: the start value, or the best any upgrade gives.
func setting(name: String) -> float:
	var best: float = Config.START[name]
	for id in owned:
		best = maxf(best, Machines.find(machine, id).gives.get(name, best))
	return best


## Lets time pass. Says whether Dad drops one now, and whether the magnet pulls.
func tick(delta: float) -> Array[StringName]:
	var happened: Array[StringName] = []
	seconds += delta
	seconds_here += delta
	takings.tick(seconds)
	doubled = maxf(doubled - delta, 0.0)
	ready = minf(ready + setting("refill") * delta, setting("hopper"))
	var dad := setting("dad")
	if dad > 0.0:
		_dad_waits += dad * delta
		if _dad_waits >= 1.0:
			_dad_waits -= 1.0
			happened.append(DAD)
	if setting("magnet") > 0.0:
		_magnet_waits -= delta
		if _magnet_waits <= 0.0:
			_magnet_waits += Config.MAGNET_EVERY
			happened.append(MAGNET)
	return happened


## Drops a handful. Gives back nothing, and takes nothing, if none are ready. Dad brings his own.
func drop(by_dad := false) -> Array[Drop]:
	var falling: Array[Drop] = []
	if not by_dad:
		if ready < 1.0:
			return falling
		ready -= 1.0
	var handful := int(setting("handful"))
	for i in handful:
		var coin := Drop.new()
		var luck := _random.randf()
		if luck < setting("gold"):
			coin.kind = Tuning.Kind.GOLD
		elif luck < setting("gold") + setting("tens"):
			coin.kind = Tuning.Kind.TENPENCE
		coin.worth = coin_worth() * pays(coin.kind)
		coin.aside = (i - (handful - 1) / 2.0) * 1.15
		falling.append(coin)
	dropped += handful
	_since_prize += handful
	return falling


## How many times over a kind of coin pays.
static func pays(kind: Tuning.Kind) -> float:
	return Config.GOLD_PAYS if kind == Tuning.Kind.GOLD else Config.TENPENCE_PAYS if kind == Tuning.Kind.TENPENCE else 1.0


## How close Dad is to dropping his next one, from 0 to 1, so he can be seen coming.
func dad_is_coming() -> float:
	return clampf(_dad_waits, 0.0, 1.0) if setting("dad") > 0.0 else 0.0


## The next prize, when enough coins have gone in and there isn't one waiting already.
func next_prize(one_waiting: bool) -> Drop:
	var every := setting("prize_every")
	if every <= 0.0 or _since_prize < every or one_waiting:
		return null
	_since_prize = 0
	var prize := Drop.new()
	prize.kind = Tuning.Kind.PRIZE
	prize.worth = coin_worth() * Config.PRIZE_PAYS
	prize.prize = Prizes.number(machine, _random.randi_range(0, Prizes.EACH - 1))
	return prize


## What a plain coin dropped now will pay.
func coin_worth() -> float:
	return float(about().coin) * setting("value") * (1.0 + Config.PRIZE_BONUS * prizes.size())


func earn(pence: float) -> void:
	money += pence
	won += 1
	charge = minf(charge + 1.0 / setting("handful"), about().party.takes)
	takings.add(pence)


## A lump of money that wasn't won on the machine: Dad's, from while you were out.
func take(pence: float) -> void:
	money += pence


## Puts a prize on the prize shelf. True the first time you win that one.
func collect(prize: int) -> bool:
	if prize in prizes:
		return false
	prizes.append(prize)
	return true


# The party piece.

func has_party() -> bool:
	return owned.size() >= Config.PARTY_AT


func party_is_ready() -> bool:
	return has_party() and charge >= about().party.takes


func use_party() -> bool:
	if not party_is_ready():
		return false
	charge = 0.0
	return true


# The shop.

func last_upgrade() -> Dictionary:
	return upgrades()[-1]


## The next few upgrades. The last one ends the machine, so it only shows once you own the rest.
func offers() -> Array[Dictionary]:
	var showing: Array[Dictionary] = []
	for upgrade: Dictionary in upgrades():
		if upgrade.id not in owned and (upgrade != last_upgrade() or owned.size() == upgrades().size() - 1):
			showing.append(upgrade)
	return showing.slice(0, Config.OFFERS)


func can_buy(id: StringName) -> bool:
	return offers().any(func(one: Dictionary) -> bool: return one.id == id) and money >= Machines.find(machine, id).cost


func buy(id: StringName) -> bool:
	if not can_buy(id):
		return false
	money -= Machines.find(machine, id).cost
	owned.append(id)
	return true


func is_broken() -> bool:
	return last_upgrade().id in owned


# The five machines.

## You've bought the arcade. There isn't a sixth.
func is_finished() -> bool:
	return is_broken() and machine == Machines.ALL.size() - 1


## How many machines are behind you.
func machines_done() -> int:
	return machine + (1 if is_broken() else 0)


## The first machine is free to play to the end. The rest open together, once.
func needs_unlocking() -> bool:
	return is_broken() and not is_finished() and not paid


func can_go_next_door() -> bool:
	return is_broken() and not is_finished() and paid


## Leaves the broken one behind, with the money in it. The prizes and what they add come along.
func go_next_door() -> bool:
	if not can_go_next_door():
		return false
	start_machine(machine + 1)
	return true


func start_machine(number: int) -> void:
	machine = number
	money = 0.0
	owned.clear()
	charge = 0.0
	doubled = 0.0
	seconds_here = 0.0
	ready = Config.START.hopper
	_dad_waits = 0.0
	_magnet_waits = Config.MAGNET_EVERY
	_since_prize = 0
	takings = Takings.new(seconds)


## All the way back to Penny Falls. The prizes stay on the shelf, and so does the key to next door.
func start_over() -> void:
	seconds = 0.0
	dropped = 0
	won = 0
	most_at_once = 0
	times_away = 0
	start_machine(0)


# Saving.

## Everything worth keeping. The coins aren't: the machine is filled afresh when the app opens. `now` is
## the phone's clock, for working out how long Dad has been left with it.
func to_save(now: float) -> Dictionary:
	return {
		"machine": machine, "money": money, "owned": owned.map(func(id: StringName) -> String: return String(id)),
		"charge": charge, "seconds_here": seconds_here, "prizes": prizes.duplicate(), "paid": paid, "times_away": times_away,
		"seconds": seconds, "dropped": dropped, "won": won, "most_at_once": most_at_once,
		"usual": takings.usual(), "left_at": now,
	}


## Takes a save back. Anything missing or odd is left as it is in a new game, so a save from the first
## playtest, which knew of one machine, opens on that one.
func from_save(save: Dictionary) -> void:
	machine = clampi(int(_number(save, "machine")), 0, Machines.ALL.size() - 1)
	money = _number(save, "money")
	charge = minf(_number(save, "charge"), about().party.takes)
	seconds = _number(save, "seconds")
	seconds_here = _number(save, "seconds_here")
	dropped = int(_number(save, "dropped"))
	won = int(_number(save, "won"))
	most_at_once = int(_number(save, "most_at_once"))
	times_away = int(_number(save, "times_away"))
	paid = save.get("paid") is bool and save.paid or machine > 0
	takings = Takings.new(seconds, _number(save, "usual"))
	for upgrade: Dictionary in upgrades():
		if String(upgrade.id) in _list(save, "owned"):
			owned.append(upgrade.id)
	for number: Variant in _list(save, "prizes"):
		if (number is float or number is int) and int(number) in range(Prizes.how_many()):
			collect(int(number))


## What Dad made while the game was shut. He only stays once he's been asked to help.
func away_pay(save: Dictionary, now: float) -> float:
	if is_broken() or setting("dad") <= 0.0:
		return 0.0
	return Away.pay(_number(save, "usual"), _number(save, "left_at"), now)


static func _number(save: Dictionary, name: String) -> float:
	var found: Variant = save.get(name, 0.0)
	var number := float(found) if found is float or found is int else 0.0
	return maxf(number, 0.0) if is_finite(number) else 0.0


static func _list(save: Dictionary, name: String) -> Array:
	var found: Variant = save.get(name, [])
	return found if found is Array else []
