class_name Stage
extends Node3D
## The garden with everything in it: the bed, what you've put out, everybody who's turned up, and what flies
## off when something's thrown or lands. `Main` tells it what's happened. It never decides anything.

var garden := Garden.new()
var crowd := Crowd.new()
var bits := Bits.new()
var sounds: Sounds

var _cars := false
var _kit: Dictionary[Placed, KitOut] = {}
var _clock := 0.0
var _show: Node3D


func _ready() -> void:
	add_child(garden)
	garden.add_child(crowd)
	garden.add_child(bits)


## Slugs or toy cars, with rings round them or not.
func dress_up(cars: bool, ringed: bool) -> void:
	if _cars == cars and crowd.ringed == ringed:
		return
	_cars = cars
	crowd.cars = cars
	crowd.ringed = ringed
	crowd.clear()
	for one: KitOut in _kit.values():
		one.queue_free()
	_kit.clear()
	if garden.bed >= 0:
		garden.leave_tyre_marks(cars)


## The hall, or the marquee, or the garden with people in it.
func to_the_show(summer: Summer, rank: Judge.Rank) -> void:
	leave_the_show()
	var ends: StringName = Beds.ALL[summer.bed()].ends
	if ends == &"open":
		_show = Visitors.new(Judge.heads(Judge.whole_bed(summer)), summer.luck)
	else:
		_show = ShowTable.new(Judge.best_three(summer), rank, ends == &"big", summer.luck)
		garden.eye.at_table = true
	garden.add_child(_show)


func has_visitors() -> bool:
	return _show is Visitors


func leave_the_show() -> void:
	if _show:
		_show.queue_free()
		_show = null
	garden.eye.at_table = false


## Makes the garden look like the summer says. With no summer, it's the first of May.
func set_out(summer: Summer) -> void:
	leave_the_show()
	var shown := summer if summer else Summer.new()
	garden.dress(shown.bed())
	garden.leave_tyre_marks(_cars)
	garden.show_slime(shown.slime)
	kit_changed(summer)


func kit_changed(summer: Summer) -> void:
	var out: Array[Placed] = []
	if summer:
		out = summer.out
	for placed: Placed in _kit.keys():
		if placed not in out:
			_kit[placed].queue_free()
			_kit.erase(placed)
	for placed in out:
		if placed in _kit:
			continue
		var made := KitOut.new(placed.what, summer.plant_size(placed.plant) if placed.plant >= 0 else 1.0, _cars)
		made.placed = placed
		made.position = Vector3(placed.at.x, 0.0, placed.at.y)
		if placed.what != &"copper":
			made.rotation.y = placed.at.x * 3.0 + placed.at.y * 5.0
		made.drop()
		garden.add_child(made)
		_kit[placed] = made


## Something drawn in every way there is, for `Main` to show the phone before it's needed.
func one_of_each() -> Node3D:
	var all := Node3D.new()
	var slug := Slug.new(&"snail", Vector2.ZERO)
	for cars: bool in [false, true]:
		all.add_child(Crawler.new(slug, cars, true))
	for what: StringName in Things.ALL:
		all.add_child(KitOut.new(what))
	var words := Label3D.new()
	words.text = "0123456789 m. Gone"
	words.font = Ui.bold
	all.add_child(words)
	for sort in Bits.SORTS:
		bits.throw(sort, Vector3.ZERO, 1)
	garden.add_child(all)
	return all


func follow(night: Night, part: float, delta: float, paused: bool) -> void:
	_clock += delta
	for placed in _kit:
		_kit[placed].follow(delta, _clock, _cars)
	if night:
		crowd.follow(night, part, _clock, 0.0 if paused else delta, 1.0)
		for placed in _kit:
			# Once it's dark the ducks are up and about, so the ones you put down aren't there.
			_kit[placed].visible = placed.what != &"ducks"
	garden.light(delta)


## One's left your hand.
func throw(slug: Slug, dir: Vector2, metres: float, how: Night.Threw) -> void:
	var crawler := crowd.let_go(slug)
	if crawler:
		crawler.get_parent().remove_child(crawler)
		var arc := Flung.new(crawler, dir, metres, how, garden.greenhouse())
		arc.landed.connect(_landed)
		garden.add_child(arc)
		bits.throw(&"soil" if _cars else &"slime", crawler.position, 5)
	sounds.play("fling", -7.0, clampf(0.75 + metres * 0.014, 0.8, 1.25))
	Buzz.fling()


func _landed(how: Night.Threw, at: Vector3) -> void:
	match how:
		Night.Threw.SMASH:
			sounds.play("smash", -3.0)
			Buzz.smash()
			garden.smash()
			bits.throw(&"glass", at, 22)
		Night.Threw.BACK:
			sounds.play("splat", -10.0, randf_range(0.9, 1.1))
			bits.throw(&"leaf", at, 4)
		_:
			sounds.play("far", -7.0, randf_range(0.9, 1.1))
			bits.throw(&"leaf", at, 5)


## What's happened since the last time it was looked at.
func hear(night: Night) -> void:
	for event in night.events:
		var at := Vector3(event[1].x, 0.12, event[1].y)
		match event[0]:
			&"plop":
				sounds.play("plop", -7.0, randf_range(0.9, 1.15))
				bits.throw(&"beer", at, 6)
			&"copper":
				sounds.play("copper", -14.0, randf_range(0.94, 1.08))
				bits.throw(&"spark", at, 4)
			&"up":
				sounds.play("up", -8.0)
				bits.throw(&"soil", at, 8)
			&"munch", &"hide":
				sounds.play("munch_1", -9.0, 0.8 if event[0] == &"munch" else 1.3)
			&"snuffle":
				sounds.play("snuffle", -6.0)
				Buzz.little()
			&"croak", &"quack":
				sounds.play(String(event[0]), -8.0, randf_range(0.92, 1.08))
	night.events.clear()
