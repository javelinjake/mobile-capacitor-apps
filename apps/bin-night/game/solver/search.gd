class_name Search
extends RefCounted
## Looks for a way through a garden: thousands at once, a new button five times a second, keeping the best few
## for each lot of bones. `clean` means every bone, the shoe, and nobody any the wiser. Otherwise it's just
## every bone and out.

## As many as it'll choose between.
const MANY := 60

## How many ways it keeps open at once for each different lot of things collected.
var keep := 60
var clean := true
var shoe := true
var longest := 300
## How many it's looked at.
var tried := 0
## Every way it found in the second after the first one.
var found: Array[PackedByteArray] = []
## The most anybody got, and how far along they were, for when there isn't a way.
var best_got := 0
var best_at := Vector2.ZERO

class Way:
	var night: Night
	var moves: PackedByteArray


func find(garden: Garden) -> PackedByteArray:
	var first := Way.new()
	first.night = Night.new(garden)
	var open: Array[Way] = [first]
	var been := {}
	var all := garden.five()
	var last := longest
	for turn in longest:
		if turn > last:
			break
		# Lots of the same bones, kept apart, so a way that's short but missed one can't crowd out the rest.
		var lots := {}
		for way in open:
			for move in Ways.MOVES.size():
				if way.night.on == &"" and move in [3, 4, 9]:
					# In the air these come to much the same as nothing.
					if move != 3:
						continue
				var night := way.night.copy()
				Ways.hold(night, move)
				tried += 1
				if night.over == Night.Over.AWAY and night.got == all and (not clean or night.nobody_knew()) and (not shoe or night.shoe):
					var whole := way.moves.duplicate()
					whole.append(move)
					found.append(whole)
					if not clean or found.size() >= MANY:
						return whole
					last = mini(last, turn + 5)
					continue
				if night.over != Night.Over.NOT_YET or clean and not night.nobody_knew():
					continue
				var key := _key(night)
				if been.has(key):
					continue
				been[key] = true
				var next := Way.new()
				next.night = night
				next.moves = way.moves.duplicate()
				next.moves.append(move)
				var lot := night.bones_had | night.lids_open << 8 | int(night.shoe) << 12
				if not lots.has(lot):
					lots[lot] = []
				lots[lot].append(next)
				if night.got > best_got:
					best_got = night.got
					best_at = Vector2(night.x, night.y)
		open.clear()
		for lot: int in lots:
			var these: Array = lots[lot]
			if these.size() > keep:
				these = _spread(these)
			for way: Way in these:
				open.append(way)
		if open.is_empty():
			break
	return PackedByteArray() if found.is_empty() else _steadiest(garden)


## The quickest way's often a knife edge. Out of everything it found, this is the one that shaky thumbs get
## away with the most.
func _steadiest(garden: Garden) -> PackedByteArray:
	var best := found[0]
	var most := -1
	for way in found:
		var good := Ways.shaky(Street.place(garden.no), way, 30)
		if good > most:
			most = good
			best = way
	return best


## Some from every metre, and out of those the quietest and least noticed.
func _spread(these: Array) -> Array:
	var metres := {}
	for way: Way in these:
		var at := roundi(way.night.x * 2.0) * 100 + roundi(way.night.y * 2.0)
		if not metres.has(at):
			metres[at] = []
		metres[at].append(way)
	for at: int in metres:
		metres[at].sort_custom(func(a: Way, b: Way) -> bool: return _worry(a.night) < _worry(b.night))
	var kept := []
	var row := 0
	while kept.size() < keep:
		var any := false
		for at: int in metres:
			if row < metres[at].size():
				kept.append(metres[at][row])
				any = true
		row += 1
		if not any:
			break
	return kept


func _worry(night: Night) -> float:
	var most := 0.0
	for one in night.feel:
		most = maxf(most, one)
	return night.noise * 0.01 + most + night.seen


func _key(n: Night) -> Array:
	var feel := 0
	for one in n.feel:
		feel = feel * 6 + int(one * 5.0)
	var lit := 0
	for one in n.lit:
		lit = lit * 4 + ceili(one * 0.6)
	var dogs := 0
	for one in n.dog_awake:
		dogs = dogs * 4 + ceili(one * 0.4)
	var rocks := 0
	for one in n.rocking:
		rocks = rocks * 8 + int(one * 3.0) + 3
	# Where things move by themselves, being here at another moment's a different thing.
	var when := 0
	if n.garden.guests or n.peering > 0.0 or _any_swing(n.garden):
		when = int(n.time / 0.8)
	return [
		roundi(n.x * 4.0), roundi(n.y * 4.0), signf(snappedf(n.vx, 1.5)), roundi(n.vy * 0.5), n.on, feel,
		int(n.noise / 12.0), n.bones_had | n.lids_open << 8 | int(n.shoe) << 12, int(n.prising * 5.0), lit,
		int(n.seen * 3.0), dogs, int(n.watching > 0.0), rocks, when, int(n.hen_cross > 0.0), n.climb >= 0.0,
	]


func _any_swing(garden: Garden) -> bool:
	for lamp in garden.lamps:
		if lamp.swing != 0.0:
			return true
	return false
