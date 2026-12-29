class_name Play
extends RefCounted
## One game: the money, the hopper, what's been bought and what's been won, and the rules for all of it.
## It knows nothing about physics, drawing or sound. Everything it hands out is plain data.

## One coin the player, or Dad, is about to drop.
class Drop:
	var kind: Tuning.Kind
	## Fixed now, so polishing the coins later doesn't change what's already in the machine.
	var worth: float
	## How far from where they aimed, in coin widths.
	var aside: float
	var prize := -1

var money := 0.0
## Tuppences ready to drop. They fill up by themselves and never cost anything.
var ready: float = Config.START.hopper
var owned: Array[StringName] = []
## The numbers of the ducks won so far, each once.
var prizes: Array[int] = []

var seconds := 0.0
var dropped := 0
var won := 0
var most_at_once := 0

var _random: RandomNumberGenerator
var _dad_waits := 0.0
var _magnet_waits := Config.MAGNET_EVERY
var _since_prize := 0
## What came in lately, as [when, pence] pairs, oldest first.
var _lately: Array[Vector2] = []


func _init(random: RandomNumberGenerator) -> void:
	_random = random


## What a setting is now: the start value, or the best any upgrade gives.
func setting(name: String) -> float:
	var best: float = Config.START[name]
	for id in owned:
		best = maxf(best, Upgrades.find(id).gives.get(name, best))
	return best


## Lets time pass. Says whether Dad drops one now, and whether the magnet pulls.
func tick(delta: float) -> Array[StringName]:
	var happened: Array[StringName] = []
	seconds += delta
	ready = minf(ready + setting("refill") * delta, setting("hopper"))
	var dad := setting("dad")
	if dad > 0.0:
		_dad_waits += dad * delta
		if _dad_waits >= 1.0:
			_dad_waits -= 1.0
			happened.append(Upgrades.DAD)
	if setting("magnet") > 0.0:
		_magnet_waits -= delta
		if _magnet_waits <= 0.0:
			_magnet_waits += Config.MAGNET_EVERY
			happened.append(Upgrades.MAGNET)
	while _lately and _lately[0].x < seconds - Config.RATE_OVER:
		_lately.pop_front()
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
		coin.kind = Tuning.Kind.TENPENCE if _random.randf() < setting("tens") else Tuning.Kind.TUPPENCE
		coin.worth = coin_worth() * (Config.TENPENCE_PAYS if coin.kind == Tuning.Kind.TENPENCE else 1.0)
		coin.aside = (i - (handful - 1) / 2.0) * 1.15
		falling.append(coin)
	dropped += handful
	_since_prize += handful
	return falling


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
	prize.prize = _random.randi_range(0, Prizes.ALL.size() - 1)
	return prize


## What a plain tuppence dropped now will pay.
func coin_worth() -> float:
	return Config.COIN_WORTH * setting("value") * (1.0 + Config.PRIZE_BONUS * prizes.size())


func earn(pence: float) -> void:
	money += pence
	won += 1
	_lately.append(Vector2(seconds, pence))


## Puts a prize on the prize shelf. True the first time you win that one.
func collect(prize: int) -> bool:
	if prize in prizes:
		return false
	prizes.append(prize)
	return true


## Pence earned over the last minute.
func a_minute() -> float:
	var sum := 0.0
	for one in _lately:
		sum += one.y
	return sum


## The next few upgrades. The last one ends the machine, so it only shows once you own the rest.
func offers() -> Array[Dictionary]:
	var showing: Array[Dictionary] = []
	for upgrade in Upgrades.ALL:
		var last: bool = upgrade.id == Upgrades.THIRD_SHELF
		if upgrade.id not in owned and (not last or owned.size() == Upgrades.ALL.size() - 1):
			showing.append(upgrade)
	return showing.slice(0, Config.OFFERS)


func can_buy(id: StringName) -> bool:
	return offers().any(func(one: Dictionary) -> bool: return one.id == id) and money >= Upgrades.price(Upgrades.find(id))


func buy(id: StringName) -> bool:
	if not can_buy(id):
		return false
	money -= Upgrades.price(Upgrades.find(id))
	owned.append(id)
	return true


func is_broken() -> bool:
	return Upgrades.THIRD_SHELF in owned


## Everything worth keeping. The coins aren't: the machine is filled afresh when the app opens.
func to_save() -> Dictionary:
	return {
		"money": money, "owned": owned.map(func(id: StringName) -> String: return String(id)), "prizes": prizes.duplicate(),
		"seconds": seconds, "dropped": dropped, "won": won, "most_at_once": most_at_once,
	}


## Takes a save back. Anything missing or odd is left as it is in a new game.
func from_save(save: Dictionary) -> void:
	money = maxf(_number(save, "money"), 0.0)
	seconds = maxf(_number(save, "seconds"), 0.0)
	dropped = int(_number(save, "dropped"))
	won = int(_number(save, "won"))
	most_at_once = int(_number(save, "most_at_once"))
	for upgrade in Upgrades.ALL:
		if String(upgrade.id) in _list(save, "owned"):
			owned.append(upgrade.id)
	for number: Variant in _list(save, "prizes"):
		if (number is float or number is int) and int(number) in range(Prizes.ALL.size()):
			collect(int(number))


static func _number(save: Dictionary, name: String) -> float:
	var found: Variant = save.get(name, 0.0)
	return float(found) if found is float or found is int else 0.0


static func _list(save: Dictionary, name: String) -> Array:
	var found: Variant = save.get(name, [])
	return found if found is Array else []
