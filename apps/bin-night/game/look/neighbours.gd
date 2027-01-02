class_name Neighbours
extends Node3D
## Everybody and everything in a garden that isn't him: the lights, who comes to the window, the dogs, the
## cats, the hens, the party, her in the deckchair and the pigeons. It draws what the rules say they're up to.

const PEOPLE: Dictionary[int, String] = {4: "mum", 6: "vest", 8: "nightie", 10: "vest", 14: "vest", 16: "suit", 22: "nightie", 24: "mum", 30: "pyjamas", 32: "nightie", 34: "vest", 36: "pyjamas"}
const PARTY: Array[String] = ["dress", "shirt", "suit", "gold"]
## Nobody's lived at number 12 since March.
const EMPTY := 12

signal woofed

var garden: Garden
var yard: Yard
var shadows := true

var lamps: Array[LampView] = []
var torches: Array[Patch] = []
var dogs: Array[DogView] = []
var cats: Array[CatView] = []
var hens: Array[HenView] = []
var guests: Array[PersonView] = []
var sleeper: PersonView
var pigeons: PigeonsView

var _animals := Node3D.new()
var _dogs_were := PackedFloat64Array()
## Which window somebody's at, or -1.
var _window := -1
var _bedrooms: Dictionary[int, int] = {}


func _init(in_yard: Yard) -> void:
	yard = in_yard
	garden = in_yard.garden


func _ready() -> void:
	add_child(_animals)
	_lights()
	_people_in()


func _lights() -> void:
	for i in garden.lamps.size():
		var lamp := garden.lamps[i]
		var view := LampView.new(lamp, lamp.at > yard.house.from + 0.2 and lamp.at < yard.house.to - 0.2)
		add_child(view)
		lamps.append(view)
		if lamp.hears:
			_bedrooms[i] = nearest_window(lamp.at)
	for bit in garden.peers:
		var torch := Patch.new(bit.y - bit.x, 2.6, Color("dfe9ff"))
		torch.position.x = (bit.x + bit.y) * 0.5
		torch.quiet = true
		add_child(torch)
		torches.append(torch)


func _people_in() -> void:
	for i in yard.windows.size():
		var window := yard.windows[i]
		window.who = PEOPLE.get(garden.no, "pyjamas")
		window.telly = not yard.house.windows[i].up and garden.no % 4 == 2 and i % 2 == 0 and garden.no != EMPTY
	if garden.awake and not garden.sat_up:
		yard.windows[nearest_window(garden.lamps[0].at if garden.lamps else garden.wide * 0.5)].always_on = true


## Puts everybody back where they start.
func begin(night: Night) -> void:
	for group: Array in [dogs, cats, hens, guests]:
		group.clear()
	for one in _animals.get_children():
		one.queue_free()
	sleeper = null
	pigeons = null
	_window = -1
	_dogs_were = night.dog_x.duplicate()
	for i in garden.dogs.size():
		var dog := DogView.new(0 if garden.no == 8 else i + garden.no / 8)
		dog.tied = Vector3(garden.dogs[i].x - 0.9, 0.3, -0.25)
		dog.position.x = garden.dogs[i].x
		_animals.add_child(dog)
		dogs.append(dog)
	for i in garden.cats.size():
		var cat := CatView.new(i if garden.cats.size() > 1 else garden.no / 6)
		cat.position = Vector3(garden.cats[i].x, garden.cats[i].y, -garden.back_at(garden.cats[i]) + 0.02)
		_animals.add_child(cat)
		cats.append(cat)
	for i in garden.hens.size():
		var hen := HenView.new(i)
		hen.position = Vector3(garden.hens[i], 0.0, 0.34 if i % 2 else -0.42)
		_animals.add_child(hen)
		hens.append(hen)
	for i in garden.guests.size():
		var guest := PersonView.new(PARTY[i % PARTY.size()])
		guest.pose = &"party"
		guest.position = Vector3(garden.guests[i].at(0.0), 0.0, -0.55)
		_animals.add_child(guest)
		guests.append(guest)
	if not is_nan(garden.chair):
		_in_the_deckchair()
	if not is_nan(garden.roost):
		pigeons = PigeonsView.new()
		pigeons.position = Vector3(garden.roost, 3.1, -2.2)
		_animals.add_child(pigeons)


func _in_the_deckchair() -> void:
	var chair := Paints.piece("bits", "deckchair")
	chair.position = Vector3(garden.chair, 0.0, -0.75)
	_animals.add_child(chair)
	sleeper = PersonView.new("sun")
	sleeper.pose = &"chair"
	sleeper.facing = 1.0
	sleeper.awake = 0.0
	chair.add_child(sleeper)


func nearest_window(x: float) -> int:
	var best := 0
	var far := INF
	for i in yard.windows.size():
		var window: Dictionary = yard.house.windows[i]
		if window.up and absf(window.x - x) < far:
			far = absf(window.x - x)
			best = i
	return best


func before_step(night: Night) -> void:
	_dogs_were = night.dog_x.duplicate()


## ---- Every frame ----


func draw(night: Night, fox: Vector3, part: float, delta: float) -> void:
	for i in lamps.size():
		lamps[i].feel = night.feel[i]
		lamps[i].lit = night.lit[i]
		lamps[i].shadows = shadows
		lamps[i].show_at(night.time, delta)
	for i in torches.size():
		var on := night.peering > 0.0 and night.peering_at == garden.peers[i]
		torches[i].on = lerpf(torches[i].on, float(on), 1.0 - exp(-delta * 14.0))
	_draw_windows(night, fox)
	_draw_dogs(night, fox, part)
	for cat in cats:
		cat.fox = fox
	for hen in hens:
		hen.fox = fox
	_draw_party(night, fox)
	if sleeper:
		sleeper.awake = move_toward(sleeper.awake, float(night.stirred > 0.0 and night.stirred <= Watch.STIRS), delta * 4.0)
		sleeper.look_at_this = fox + Vector3(0.0, 0.3, 0.0) if night.stirred > 0.0 else Vector3.INF


func _draw_dogs(night: Night, fox: Vector3, part: float) -> void:
	for i in dogs.size():
		var dog := dogs[i]
		var x := lerpf(_dogs_were[i], night.dog_x[i], clampf(part, 0.0, 1.0))
		dog.going = Vector2((night.dog_x[i] - _dogs_were[i]) / Night.STEP if night.over == Night.Over.NOT_YET else 0.0, 0.0)
		dog.awake = night.dog_awake[i] > 0.0
		if absf(dog.going.x) > 0.2:
			dog.facing = 1 if dog.going.x > 0.0 else -1
		elif dog.awake:
			dog.facing = 1 if fox.x > x else -1
		dog.position = Vector3(x, 0.0, 0.12 + 0.72 * _round_things(x))
		dog.look_at_this = fox + Vector3(0.0, 0.4, 0.0) if dog.awake else Vector3.INF
		if dog.awake and absf(dog.going.x) < 0.2 and dog.can_bark():
			dog.bark()
			woofed.emit()


## A dog goes round the front of things. One when she's right beside something.
func _round_things(x: float) -> float:
	var near := 0.0
	for i in garden.solid_high.size():
		var away := maxf(garden.solid_from[i] - x, x - garden.solid_to[i])
		near = maxf(near, 1.0 - smoothstep(0.15, 0.85, away))
	return near


func _draw_party(night: Night, fox: Vector3) -> void:
	for i in guests.size():
		var guest := garden.guests[i]
		var it_was_them := false
		if night.seen_by == Night.By.GUEST:
			var away := (fox.x - guest.at(night.time)) * guest.facing(night.time)
			it_was_them = away > -0.4 and away < Garden.Guest.SEES + 0.3
		guests[i].position.x = guest.at(night.time)
		guests[i].facing = guest.facing(night.time)
		guests[i].walking = guest.is_walking(night.time) and night.over == Night.Over.NOT_YET
		guests[i].look_at_this = fox + Vector3(0.0, 0.4, 0.0) if it_was_them and night.seen > 0.0 else Vector3.INF
		guests[i].pose = &"point" if it_was_them and night.over == Night.Over.SEEN else &"party"


func _draw_windows(night: Night, fox: Vector3) -> void:
	var looking := night.watching > 0.0
	var coming := night.coming > 0.25 or night.peering > 0.0
	if garden.no == EMPTY or not yard.windows:
		return
	if not looking and not coming:
		_window = -1
	elif _window < 0 or garden.sat_up and absf(yard.windows[_window].position.x - night.x) > 3.5:
		_window = nearest_window(_where_from(night))
	for i in yard.windows.size():
		var window := yard.windows[i]
		window.fox = fox + Vector3(0.0, 0.3, 0.0)
		window.wanted = i == _window and (looking or night.peering > 0.0)
		window.lit = float(i == _window)
	for i in _bedrooms:
		if night.lit[i] > 0.0:
			yard.windows[_bedrooms[i]].lit = 1.0


## Somebody comes to whichever window's nearest the trouble.
func _where_from(night: Night) -> float:
	if night.peering > 0.0:
		return (night.peering_at.x + night.peering_at.y) * 0.5
	for i in lamps.size():
		if night.lit[i] > 0.0:
			return garden.lamps[i].at
	return night.x


## Where somebody's looking out from, if they are.
func at_window() -> Vector3:
	return yard.windows[_window].position if _window >= 0 else Vector3.INF


func nearest_dog(x: float) -> Vector3:
	return _nearest(dogs, x)


func nearest_guest(x: float) -> Vector3:
	return _nearest(guests, x)


func _nearest(of: Array, x: float) -> Vector3:
	var best := Vector3(x, 0.0, 0.0)
	var far := INF
	for one: Node3D in of:
		if absf(one.position.x - x) < far:
			far = absf(one.position.x - x)
			best = one.position
	return best


## Whatever's most worth him worrying about.
func worry(night: Night) -> Vector3:
	for i in dogs.size():
		if night.dog_awake[i] > 0.0:
			return dogs[i].position + Vector3(0.0, 0.6, 0.0)
	if night.watching > 0.0 and _window >= 0:
		return yard.windows[_window].position
	for i in lamps.size():
		if night.lit[i] > 0.0 or night.feel[i] > 0.25:
			return Vector3(garden.lamps[i].at, LampView.HIGH, Yard.WALL)
	for cat in cats:
		if absf(cat.position.x - night.x) < 2.2 and absf(cat.position.y - night.y) < 0.8:
			return cat.position + Vector3(0.0, 0.4, 0.0)
	return Vector3.INF
