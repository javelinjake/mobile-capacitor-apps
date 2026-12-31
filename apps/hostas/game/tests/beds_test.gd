extends Check
## The three beds, played by pretend gardeners.

const SUMMERS := 16


func test_every_bed_makes_sense() -> void:
	for i in Beds.ALL.size():
		var bed := Beds.ALL[i]
		same(bed.from, i * 10 + 1, bed.name)
		same(bed.come.size(), 10, "%s nights" % bed.name)
		same(bed.come.max(), bed.come[9], "%s's worst night is the last" % bed.name)
		yes(bed.come[4] < bed.come[3], "%s's fifth night's a bit easier" % bed.name)
		for a in bed.plants.size():
			for b in a:
				yes(bed.plants[a].at.distance_to(bed.plants[b].at) > (bed.plants[a].size + bed.plants[b].size) * 0.85, "%s and %s are on top of each other" % [bed.plants[a].name, bed.plants[b].name])


func test_next_doors_number_goes_with_how_many_you_flung() -> void:
	var came: Array[int] = []
	for gone: int in [0, 60, 150, 260, 400]:
		var summer := on_night(21)
		summer.gone = gone
		came.append(summer.how_many())
	for i in 4:
		yes(came[i + 1] > came[i], "%s" % [came])
	yes(came[4] > came[0] * 1.6, "hundreds against none: %s" % [came])


func test_the_big_show_takes_your_best_three_from_any_bed() -> void:
	# 1. Set up: a good May, a bad July, and next door's in a state.
	var summer := on_night(30)
	summer.beds_behind = [[1.0, 1.0, 0.2, 0.2, 0.2], [0.1, 0.1, 0.1, 0.1, 0.1, 0.1]]
	summer.leaf.assign([0.95, 0.1, 0.1, 0.1, 0.1])
	# 2. Do one thing: pick.
	var best := Judge.best_three(summer)
	# 3. Check: the best of August, then two from May, which nobody's watched for twenty nights.
	same(best.map(func(one: Array) -> int: return one[0]), [2, 0, 0], "which beds")
	near(best[1][2], 0.7, 0.001, "what's left of one from May")


func test_an_open_garden_gets_more_heads_the_better_it_looks() -> void:
	yes(Judge.heads(1.0) > Judge.heads(0.7) and Judge.heads(0.7) > Judge.heads(0.3), "heads")
	same(Judge.heads(0.0), 3, "a few always come")


## How each of so many summers ended, in one bed.
func _play(kind: String, bed: int, gone: int) -> Array[int]:
	var ranks: Array[int] = []
	for luck in SUMMERS:
		var summer := on_night(bed * 10 + 1, luck + 1)
		summer.gone = gone
		for i in bed:
			summer.beds_behind.append([])
		Gardener.new(kind, luck + 1).play_bed(summer)
		ranks.append(Judge.result(summer))
	return ranks


func _check_bed(bed: int, gone: int) -> void:
	var beginner := _play("beginner", bed, gone)
	var something := beginner.filter(func(rank: int) -> bool: return rank > 0).size()
	yes(something >= SUMMERS * 3 / 4, "a beginner came home with something %d times in %d" % [something, SUMMERS])
	var nothing := _play("nothing", bed, gone)
	same(nothing.max(), 0, "doing nothing")


func test_a_beginner_gets_something_from_the_back_door() -> void:
	_check_bed(0, 0)


func test_a_beginner_gets_something_from_the_shady_side() -> void:
	_check_bed(1, 60)


func test_a_beginner_gets_something_from_next_doors() -> void:
	_check_bed(2, 130)


func test_tapping_to_throw_does_about_as_well_as_flicking() -> void:
	var good := mean(_play("good", 0, 0))
	var tap := mean(_play("tap", 0, 0))
	near(tap, good, 0.8, "places at the show")
