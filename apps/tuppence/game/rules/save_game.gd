class_name SaveGame
## Turns a game into plain data to keep, and back. Anything missing or odd in a save is left as it is in a
## new game, so saves from older versions open, and a damaged one never stops the game.


## Everything worth keeping. The coins aren't: the machine is filled afresh when the app opens. `now` is
## the phone's clock, for working out how long Dad has been left with it.
static func from(play: Play, now: float) -> Dictionary:
	var kept := machine_as_left(play, false)
	kept.merge({
		"machine": play.machine, "others": play.others.duplicate(true), "broken": play.broken.duplicate(),
		"prizes": play.prizes.duplicate(), "standing": play.standing.duplicate(), "paid": play.paid,
		"times_away": play.times_away, "lucky": play.lucky.to_save(), "fifty": play.fifty.to_save(),
		"stalls": play.stalls.duplicate(), "seen_all": play.seen_all,
		"seconds": play.seconds, "dropped": play.dropped, "won": play.won, "most_at_once": play.most_at_once,
		"best_fall": play.best_fall,
		"left_at": now,
	})
	return kept


## This machine, for when you come back to it. A broken one is mended on the way out unless you're
## only saving, when you're still stood in front of it.
static func machine_as_left(play: Play, leaving := true) -> Dictionary:
	var has := play.owned.map(func(id: StringName) -> String: return String(id))
	var mended := play.mended
	if leaving and play.is_broken():
		has.erase(String(play.last_upgrade().id))
		mended = true
	return {
		"money": play.money, "owned": has, "charge": play.charge, "seconds_here": play.seconds_here,
		"usual": play.takings.usual(), "mended": mended,
	}


## Puts a machine back as it was left.
static func set_out(play: Play, kept: Dictionary) -> void:
	play.money = number(kept, "money")
	play.seconds_here = number(kept, "seconds_here")
	play.takings = Takings.new(play.seconds, number(kept, "usual"))
	play.owned.clear()
	var had := list(kept, "owned")
	for upgrade: Dictionary in play.upgrades():
		# Heavier coins made way for the machine's own upgrade in 0.3, so whoever had one has the other.
		if String(upgrade.id) in had or upgrade.gives.has("trick") and "heavy" in had and play.machine < Play.GHOST:
			play.owned.append(upgrade.id)
	play.mended = kept.get("mended") is bool and kept.mended and not play.is_broken()
	play.charge = minf(number(kept, "charge"), play.party_takes())
	play.ready = play.hopper_holds()


static func open(play: Play, save: Dictionary) -> void:
	play.machine = clampi(int(number(save, "machine")), 0, Machines.ALL.size() - 1)
	play.seconds = number(save, "seconds")
	play.dropped = int(number(save, "dropped"))
	play.won = int(number(save, "won"))
	play.most_at_once = int(number(save, "most_at_once"))
	play.best_fall = int(number(save, "best_fall"))
	play.times_away = int(number(save, "times_away"))
	play.paid = yes(save, "paid") or play.machine > 0
	play.seen_all = yes(save, "seen_all")
	for found in _numbers(save, "prizes", Prizes.how_many()):
		play.collect(found)
	for found in _numbers(save, "standing", Prizes.how_many()):
		if found not in play.standing:
			play.stand(found)
	set_out(play, save)
	_find_broken(play, save)
	play.lucky.from_save(save.get("lucky"))
	play.fifty.from_save(save.get("fifty"))
	if save.get("stalls") is Dictionary:
		for name: String in save.stalls:
			play.stalls[name] = number(save.stalls, name)


## Until 0.3 you could only go forwards and nothing was kept of the machines behind you, so in a save from
## before then every machine before this one was broken. They're all mended now. START AGAIN, after the credits,
## went back to Penny Falls and kept only the prizes, so the prizes say how far you'd got.
static func _find_broken(play: Play, save: Dictionary) -> void:
	play.broken = _numbers(save, "broken", Machines.ALL.size())
	if not save.has("broken"):
		var farthest := play.machine
		for prize in play.prizes:
			farthest = maxi(farthest, Prizes.machine_of(prize))
		play.broken.assign(range(farthest))
		if play.machine < farthest and farthest == Play.LAST:
			play.broken.append(farthest)
	if play.is_broken() and play.machine not in play.broken:
		play.broken.append(play.machine)
	var others: Dictionary = save.others if save.get("others") is Dictionary else {}
	for n in Machines.ALL.size():
		if n == play.machine:
			continue
		if others.get(str(n), others.get(n)) is Dictionary:
			play.others[n] = others.get(str(n), others.get(n))
		elif n in play.broken:
			play.others[n] = all_mended(n)


## A machine with everything on it but the thing that broke it.
static func all_mended(machine: int) -> Dictionary:
	var ids := Machines.ALL[machine].upgrades.slice(0, -1).map(func(one: Dictionary) -> String: return String(one.id)) as Array
	return {"money": 0.0, "owned": ids, "mended": true}


## What Dad made while the game was shut. He only stays once he's been asked to help.
static func away_pay(play: Play, save: Dictionary, now: float) -> float:
	if play.is_broken() or play.setting("dad") <= 0.0:
		return 0.0
	return Away.pay(number(save, "usual"), number(save, "left_at"), now, play.power("away_most")) * play.power("away")


static func number(save: Dictionary, name: String) -> float:
	var found: Variant = save.get(name, 0.0)
	var much := float(found) if found is float or found is int else 0.0
	return maxf(much, 0.0) if is_finite(much) else 0.0


static func list(save: Dictionary, name: String) -> Array:
	var found: Variant = save.get(name, [])
	return found if found is Array else []


static func yes(save: Dictionary, name: String) -> bool:
	return save.get(name) is bool and save[name]


## A list of whole numbers from 0 up to but not including `most`, each once.
static func _numbers(save: Dictionary, name: String, most: int) -> Array[int]:
	var found: Array[int] = []
	for one: Variant in list(save, name):
		if (one is float or one is int) and int(one) in range(most) and int(one) not in found:
			found.append(int(one))
	return found
