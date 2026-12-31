extends Check
## What's buried where.


func test_same_garden_every_time() -> void:
	for n in 200:
		var a := Garden.buried(42, n)
		var b := Garden.buried(42, n)
		if not a:
			continue
		yes(a.id == b.id and a.spot == b.spot, "slot %d" % n)


func test_nothing_in_a_room_or_out_of_reach() -> void:
	var wrong: Array[String] = []
	for from in 12:
		for n in 700:
			var it := Garden.buried(from, n)
			if it and (absf(it.spot.x) > Ground.SIDE - 0.4 or Rooms.in_the_way(it.spot, 0.0)):
				wrong.append("%s at %s" % [it.id, it.spot])
	same(wrong.slice(0, 5), [] as Array[String], "%d in a room or too far over" % wrong.size())


func test_everything_turns_up() -> void:
	var missing := {}
	for from in 6:
		var seen := {}
		for n in 900:
			var it := Garden.buried(from, n)
			if it:
				seen[it.id] = true
		for row: Array in Catalogue.ALL:
			if not seen.has(row[0]):
				missing[row[0]] = from
	same(missing, {}, "finds that never turn up in 900 goes")


func test_two_things_in_the_first_two_metres() -> void:
	for from in 50:
		var close := 0
		for it in Garden.between(from, 0.0, 3.2):
			if absf(it.spot.x) < 2.0:
				close += 1
		yes(close >= 2, "garden %d has %d finds near the top" % [from, close])


func test_no_gap_goes_on_for_long() -> void:
	for from in 8:
		var last := 0.0
		for n in 600:
			var it := Garden.buried(from, n)
			if not it:
				last = maxf(last, Garden.slot_top(n + 1))
				continue
			yes(it.deep - last < 4.5, "nothing between %.1f and %.1f" % [last, it.deep])
			last = it.deep


func test_never_the_same_ground_twice_running() -> void:
	var last := -1
	for n in 200:
		var band := Layers._band(n)
		yes(band[1] != last, "%s twice at %.0f m" % [Layers.NAMES[band[1]], band[0]])
		last = band[1]
