class_name Game
extends RefCounted
## Everything that's true about somebody's garden, and what they can do about it. No screens, no clock of its own:
## the time is always handed in.

## A find on its way up: what it is, how deep it was, and whether the spade went through it (which
## it can't any more, but some old buckets have one in).
class Found:
	var id: String
	var deep: float
	var broken: bool

	func _init(what := "", from := 0.0, spoilt := false) -> void:
		id = what
		deep = from
		broken = spoilt

var seed_ := 1
var money := 0
var levels := {"tool": 0, "bucket": 0, "lamp": 0, "winch": 0}
var bucket: Array[Found] = []
## Dug out when the bucket was full, and left lying about: [what, how deep it was, x, y].
var dropped: Array = []
## Slots in the ground that are empty now.
var taken := {}
## How many of each thing he's ever found, and which are on the shelf.
var found := {}
var shelf := {}
var deepest := 0.0
var deep := 0.0
var dave := Dave.new()
## Who's asking for what, and when they stop.
var notice := ""
var notice_until := 0
var rooms := {}
var trips := 0
var played := 0.0
var last_seen := 0
var told := {}


func _init(from := 1) -> void:
	seed_ = from


func holds() -> int:
	return Config.bucket_holds(levels.bucket)


func room_left() -> int:
	return maxi(0, holds() - bucket.size())


func take(slot: int, id: String, from: float, spoilt := false) -> Found:
	var made := Found.new(id, from, spoilt)
	taken[slot] = 1
	bucket.append(made)
	return made


## Off the floor, when there's room again.
func pick_up(id: String, from: float) -> Found:
	var made := Found.new(id, from)
	bucket.append(made)
	return made


func went(to: float) -> void:
	deep = maxf(to, 0.0)
	deepest = maxf(deepest, deep)


## What somebody would give for it today.
func worth(it: Found, now: int) -> int:
	var pays := (Config.FIND_WORTH + Config.FIND_DEEPER * it.deep) * Catalogue.worth(it.id)
	pays *= 1.0 + shelf.size() * Config.SHELF_DRAWS
	if it.broken:
		pays *= Config.BROKEN
	if wanted(it.id, now):
		pays *= Config.WANTED
	return maxi(1, roundi(pays))


func wanted(id: String, now: int) -> bool:
	return notice != "" and now < notice_until and Catalogue.family(id) == notice


func can_keep(it: Found) -> bool:
	return not shelf.has(it.id) and not it.broken


## Out of the bucket and into somebody's hands. Returns what they paid.
func sell(it: Found, now: int) -> int:
	if not bucket.has(it):
		return 0
	var pays := worth(it, now)
	bucket.erase(it)
	_count(it)
	money += pays
	return pays


func keep(it: Found) -> bool:
	if not bucket.has(it) or not can_keep(it):
		return false
	bucket.erase(it)
	_count(it)
	shelf[it.id] = roundi(it.deep)
	return true


func _count(it: Found) -> void:
	found[it.id] = int(found.get(it.id, 0)) + 1


## Sell everything that's left.
func sell_all(now: int) -> int:
	var total := 0
	for it: Found in bucket.duplicate():
		total += sell(it, now)
	return total


func price(what: String) -> int:
	return Config.price(what, levels[what])


func can_buy(what: String) -> bool:
	return money >= price(what)


func buy(what: String) -> bool:
	if not can_buy(what):
		return false
	money -= price(what)
	levels[what] += 1
	return true


func ride_time() -> float:
	return Config.ride_time(levels.winch, deep)


func lamp_reach() -> float:
	return Config.lamp_reach(levels.lamp)


## A fresh card on the noticeboard, if the old one's done: something he's deep enough to find.
func look_at_notices(now: int) -> void:
	if notice != "" and now < notice_until:
		return
	var day := now / 86400
	var could: Array[String] = []
	for row: Array in Catalogue.ALL:
		var family: String = row[7]
		if row[3] < deepest + 6.0 and row[4] > deepest * 0.8 and family != notice and not could.has(family):
			could.append(family)
	if could.is_empty() or deepest < 6.0:
		return
	could.sort()
	notice = could[hash(Vector2i(seed_, day)) % could.size()]
	notice_until = (day + Config.NOTICE_DAYS) * 86400


func to_save() -> Dictionary:
	var in_bucket := []
	for it in bucket:
		in_bucket.append([it.id, it.deep, it.broken])
	return {
		"version": 2, "seed": seed_, "money": money, "levels": levels.duplicate(), "bucket": in_bucket, "dropped": dropped.duplicate(true),
		"taken": PackedInt32Array(taken.keys()), "found": found.duplicate(), "shelf": shelf.duplicate(), "deepest": deepest,
		"deep": deep, "dave": dave.to_save(), "notice": notice, "notice_until": notice_until, "rooms": rooms.duplicate(),
		"trips": trips, "played": played, "last_seen": last_seen, "told": told.duplicate(),
	}


static func from_save(kept: Dictionary) -> Game:
	var made := Game.new(int(kept.get("seed", 1)))
	made.money = int(kept.get("money", 0))
	for what: String in made.levels:
		made.levels[what] = int((kept.get("levels", {}) as Dictionary).get(what, 0))
	# There was only a spade to begin with. He gets the tool that's nearest to what his had got to.
	if int(kept.get("version", 1)) < 2:
		made.levels.tool = Tools.from_old(int((kept.get("levels", {}) as Dictionary).get("spade", 0)))
	for each: Array in kept.get("bucket", []):
		made.bucket.append(Found.new(each[0], each[1], each[2]))
	made.dropped = kept.get("dropped", [])
	for slot: int in kept.get("taken", PackedInt32Array()):
		made.taken[slot] = 1
	made.found = kept.get("found", {})
	made.shelf = kept.get("shelf", {})
	made.deepest = kept.get("deepest", 0.0)
	made.deep = kept.get("deep", 0.0)
	made.dave = Dave.from_save(kept.get("dave", {}))
	made.notice = kept.get("notice", "")
	made.notice_until = int(kept.get("notice_until", 0))
	made.rooms = kept.get("rooms", {})
	made.trips = int(kept.get("trips", 0))
	made.played = kept.get("played", 0.0)
	made.last_seen = int(kept.get("last_seen", 0))
	made.told = kept.get("told", {})
	return made
