class_name Play
extends RefCounted
## One game: which machine you're on, the money, the hopper, what's been bought and won, and the rules
## for all of it. It knows nothing about physics, drawing or sound. Everything it hands out is plain data.
## Turning a game into a save and back is in save_game.gd.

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
## Five to break, and then the one round the back.
const LAST := 4
const GHOST := 5

## Its place in Machines.ALL. Everything down to `mended` belongs to this machine.
var machine := 0
var money := 0.0
## Coins ready to drop. They fill up by themselves and never cost anything.
var ready: float = Config.START.hopper
var owned: Array[StringName] = []
## Coins won towards the party piece, and seconds left of double pay.
var charge := 0.0
var doubled := 0.0
var seconds_here := 0.0
## Broken once, and put back together with everything on it. There's nothing left to buy.
var mended := false

## The other machines as you left them, by number: money, owned, charge, seconds_here, usual, mended.
var others := {}
## The numbers of the machines you've broken at least once.
var broken: Array[int] = []
## The numbers of the prizes won so far, each once. They come with you.
var prizes: Array[int] = []
## The three standing on top of the machine. What they do is in prizes.json.
var standing: Array[int] = []
## The other machines have been opened.
var paid := false
## How many times Dad has minded the machine, so he doesn't say the same thing twice running.
var times_away := 0
var lucky := Lucky.new()
var fifty := Fifty.new()
## What each side stall is worth to you so far: the best you've done.
var stalls := {}
## The ending for having every prize has been seen.
var seen_all := false

var seconds := 0.0
var dropped := 0
var won := 0
var most_at_once := 0
## The biggest fall there's been while playing. When a machine breaks doesn't count.
var best_fall := 0
var takings := Takings.new()
## What the time is, for the prizes that mind. The tests put their own in.
var clock: Callable = Time.get_datetime_dict_from_system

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


## What the prizes on top add up to for one thing. See Powers.
func power(name: String) -> float:
	return Powers.of(standing, name)


func hopper_holds() -> float:
	return setting("hopper") + power("hopper")


func dad_a_second() -> float:
	return setting("dad") * power("dad") + power("sheet")


## Lets time pass. Says whether Dad drops one now, and whether the magnet pulls.
func tick(delta: float) -> Array[StringName]:
	var happened: Array[StringName] = []
	seconds += delta
	seconds_here += delta
	takings.tick(seconds)
	doubled = maxf(doubled - delta, 0.0)
	ready = minf(ready + setting("refill") * power("refill") * delta, hopper_holds())
	var dad := dad_a_second()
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
	var handful := int(setting("handful")) + (1 if _random.randf() < power("spare") else 0)
	for i in handful:
		var coin := Drop.new()
		var luck := _random.randf()
		var gold := setting("gold") + power("gold")
		if not by_dad and lucky.take():
			coin.kind = Tuning.Kind.LUCKY
		elif luck < gold:
			coin.kind = Tuning.Kind.GOLD
		elif luck < gold + setting("tens"):
			coin.kind = Tuning.Kind.TENPENCE
		dropped += 1
		_since_prize += 1
		coin.worth = coin_worth() * pays(coin.kind) * _found(coin.kind)
		coin.aside = (i - (handful - 1) / 2.0) * 1.15
		falling.append(coin)
	return falling


## How many times over a kind of coin pays.
static func pays(kind: Tuning.Kind) -> float:
	match kind:
		Tuning.Kind.GOLD:
			return Config.GOLD_PAYS
		Tuning.Kind.TENPENCE:
			return Config.TENPENCE_PAYS
		Tuning.Kind.LUCKY:
			return Config.LUCKY_PAYS
	return 1.0


## What the prizes on top do for one particular coin.
func _found(kind: Tuning.Kind) -> float:
	var more := 1.0
	if kind == Tuning.Kind.GOLD:
		more *= power("gold_pays")
	elif kind == Tuning.Kind.LUCKY:
		more *= power("lucky")
	if _random.randf() < power("found"):
		more *= 2.0
	if dropped % 13 == 0:
		more *= power("thirteenth")
	return more


## How close Dad is to dropping his next one, from 0 to 1, so he can be seen coming.
func dad_is_coming() -> float:
	return clampf(_dad_waits, 0.0, 1.0) if dad_a_second() > 0.0 else 0.0


## The next prize, when enough coins have gone in and there isn't one waiting already. A mended machine
## only gives you ones you haven't got, for as long as there are any.
func next_prize(one_waiting: bool) -> Drop:
	var every := setting("prize_every") * power("prizes")
	if every <= 0.0 or _since_prize < every or one_waiting:
		return null
	_since_prize = 0
	var prize := Drop.new()
	prize.kind = Tuning.Kind.PRIZE
	prize.worth = coin_worth() * Config.PRIZE_PAYS
	var missing := missing_here()
	if mended and missing:
		prize.prize = missing[_random.randi_range(0, missing.size() - 1)]
	else:
		prize.prize = Prizes.number(machine, _random.randi_range(0, Prizes.EACH - 1))
	return prize


## This machine's prizes that aren't on the shelf yet.
func missing_here() -> Array[int]:
	var missing: Array[int] = []
	for place in Prizes.EACH:
		if Prizes.number(machine, place) not in prizes:
			missing.append(Prizes.number(machine, place))
	return missing


## What a plain coin dropped now will pay.
func coin_worth() -> float:
	return float(about().coin) * setting("value") * (1.0 + Config.PRIZE_BONUS * prizes.size()) * power("worth") * Powers.at_this_hour(standing, clock.call())


func earn(pence: float) -> void:
	money += pence
	won += 1
	if not about().party.has("by"):
		add_charge(1.0 / setting("handful"))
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


func has_them_all() -> bool:
	return prizes.size() >= Prizes.how_many()


## Stands a prize on top of the machine, or takes it down. There's room for three, so the one that's been
## there longest makes way.
func stand(prize: int) -> void:
	if prize in standing:
		standing.erase(prize)
	elif prize in prizes:
		standing.append(prize)
		if standing.size() > Config.ROOM_ON_TOP:
			standing.pop_front()


# The party piece.

func has_party() -> bool:
	return owned.size() >= Config.PARTY_AT


func party_takes() -> float:
	return about().party.takes * power("party")


func add_charge(much: float) -> void:
	charge = minf(charge + much, party_takes())


func party_is_ready() -> bool:
	return has_party() and charge >= party_takes()


func use_party() -> bool:
	if not party_is_ready():
		return false
	charge = 0.0
	if power("party_fills") > 0.0:
		ready = hopper_holds()
	return true


# The shop.

func last_upgrade() -> Dictionary:
	return upgrades()[-1]


## The next few upgrades. The last one ends the machine, so it only shows once you own the rest.
func offers() -> Array[Dictionary]:
	var showing: Array[Dictionary] = []
	if mended:
		return showing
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
	if is_broken() and machine not in broken:
		broken.append(machine)
	return true


func is_broken() -> bool:
	return last_upgrade().id in owned


# From one machine to another.

## You've just bought the arcade.
func is_finished() -> bool:
	return is_broken() and machine == LAST


## The arcade's yours: the fifth machine has been broken, now or a while ago.
func owns_arcade() -> bool:
	return LAST in broken


## How many of the five that save the pier are behind you.
func machines_done() -> int:
	return broken.filter(func(number: int) -> bool: return number <= LAST).size()


## Whether you can go to a machine. The first is free. The rest open once they've been unlocked, each when
## the one before it breaks.
func is_open(number: int) -> bool:
	return number == 0 or number in broken or number == machine or (paid and number - 1 in broken)


## The first machine is free to play to the end. The rest open together, once.
func needs_unlocking() -> bool:
	return is_broken() and machine < LAST and not paid


## Whether there's a machine after this one that you've never been to.
func is_new_next_door() -> bool:
	return machine < GHOST and machine + 1 not in broken and not others.has(machine + 1)


func can_go_next_door() -> bool:
	return is_broken() and machine < LAST and paid


## On to the next one, taking the prizes and what they add. This one is mended for when you come back.
func go_next_door() -> bool:
	return can_go_next_door() and visit(machine + 1)


## Goes to any machine that's open, just as you left it.
func visit(number: int) -> bool:
	if not is_open(number):
		return false
	if number != machine:
		others[machine] = SaveGame.machine_as_left(self)
		var there: Dictionary = others.get(number, {})
		others.erase(number)
		start_machine(number)
		SaveGame.set_out(self, there)
	mend()
	return true


## Puts a broken machine back together with everything but the thing that broke it.
func mend() -> void:
	if is_broken():
		owned.erase(last_upgrade().id)
		mended = true


## A machine with nothing bought and nothing in the bank. What you've broken stays broken.
func start_machine(number: int) -> void:
	machine = number
	money = 0.0
	owned.clear()
	charge = 0.0
	doubled = 0.0
	seconds_here = 0.0
	mended = false
	lucky.hand_back()
	ready = hopper_holds()
	_dad_waits = 0.0
	_magnet_waits = Config.MAGNET_EVERY
	_since_prize = 0
	takings = Takings.new(seconds)
