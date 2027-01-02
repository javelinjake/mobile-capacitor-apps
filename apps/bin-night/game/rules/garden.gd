class_name Garden
extends RefCounted
## One garden, got ready for playing. The lists in `Gardens` are easy to read and change; this is the same
## thing, laid out so the rules and the solver can get at it quickly.

## Somewhere a light looks. `low` and `high` are how far up it can see.
class Lamp:
	var at: float
	var from: float
	var to: float
	var low := -1.0
	var high := 2.6
	## A camera: how far it swings either way, and how long there and back takes.
	var swing := 0.0
	var takes := 1.0
	## It's a bedroom light. It doesn't see anything. It comes on when there's a noise.
	var hears := false

	## The middle of what it's watching, this far into the night.
	func middle(time: float) -> float:
		var still := (from + to) * 0.5
		return still if swing == 0.0 else still + swing * sin(time * TAU / takes)

	func sees(x: float, y: float, time: float) -> bool:
		if y < low or y > high:
			return false
		if swing == 0.0:
			return x > from and x < to
		return absf(x - middle(time)) < (to - from) * 0.5


## Somebody wandering about, there and back, with a stop at each end.
class Guest:
	const PACE := 0.8
	const STOPS := 1.6
	const SEES := 3.2
	var from: float
	var to: float
	var starts: float

	func _when(time: float) -> float:
		var walk := (to - from) / PACE
		return fposmod(time + starts, (walk + STOPS) * 2.0)

	func at(time: float) -> float:
		var walk := (to - from) / PACE
		var t := _when(time)
		if t < walk:
			return from + t * PACE
		t -= walk + STOPS
		if t < 0.0:
			return to
		return maxf(from, to - t * PACE)

	## Which way they're looking. They turn round halfway through a stop.
	func facing(time: float) -> int:
		var walk := (to - from) / PACE
		var t := _when(time)
		return 1 if t < walk + STOPS * 0.5 or t > (walk + STOPS) * 2.0 - STOPS * 0.5 else -1

	func is_walking(time: float) -> bool:
		var walk := (to - from) / PACE
		return fmod(_when(time), walk + STOPS) < walk


static var _ready_made: Dictionary[int, Garden] = {}

var list: Dictionary
var no: int
var wide: float
var awake: bool
## He's at the window all night.
var sat_up: bool
## The lights are better here: four seconds of sneaking, not six.
var sharp: bool
var music: bool
var rain: bool
var ground_to := PackedFloat64Array()
var ground_is: Array[StringName] = []
var solid_from := PackedFloat64Array()
var solid_to := PackedFloat64Array()
var solid_high := PackedFloat64Array()
var solid_is: Array[StringName] = []
var ledge_from := PackedFloat64Array()
var ledge_to := PackedFloat64Array()
var ledge_high := PackedFloat64Array()
var ledge_back := PackedFloat64Array()
var ledge_is: Array[StringName] = []
var lids := PackedInt32Array()
## Which of the lids has a brick on, by its place in `lids`, and the bit he looks at when he hears it land.
var bricks := PackedInt32Array()
var peers: Array[Vector2] = []
var bones: Array[Vector2] = []
var shoe: Vector2
var lamps: Array[Lamp] = []
var cover: Array[Vector2] = []
## Where each one sleeps, and how far its lead goes left and right.
var dogs: Array[Vector3] = []
var cats: Array[Vector2] = []
var hens := PackedFloat64Array()
var guests: Array[Guest] = []
## Somebody asleep in a deckchair, or NAN.
var chair := NAN
## Pigeons, or NAN.
var roost := NAN


static func number(place: int) -> Garden:
	if place not in _ready_made:
		_ready_made[place] = Garden.new(Gardens.ALL[place])
	return _ready_made[place]


func _init(from: Dictionary) -> void:
	list = from
	no = from.no
	wide = from.wide
	awake = from.get("awake", false)
	sat_up = from.get("sat_up", false)
	sharp = from.get("sharp", false)
	music = from.get("music", false)
	rain = from.get("rain", false)
	for one: Array in from.ground:
		ground_to.append(one[1])
		ground_is.append(StringName(one[2]))
	for one: Array in from.solid:
		solid_from.append(one[0])
		solid_to.append(one[1])
		solid_high.append(one[2])
		solid_is.append(StringName(one[3]))
	for one: Array in from.ledge:
		ledge_from.append(one[0])
		ledge_to.append(one[1])
		ledge_high.append(one[2])
		ledge_is.append(StringName(one[3]))
		ledge_back.append(one[4])
	for one: int in from.lids:
		lids.append(one)
	for one: Array in from.bones:
		bones.append(Vector2(one[0], one[1]))
	shoe = Vector2(from.shoe[0], from.shoe[1])
	for one: Array in from.get("light", []):
		lamps.append(_lamp(one))
	for one: Array in from.get("cover", []):
		cover.append(Vector2(one[0], one[1]))
	for one: Array in from.get("dogs", []):
		dogs.append(Vector3(one[0], one[1], one[2]))
	for one: Array in from.get("cats", []):
		cats.append(Vector2(one[0], one[1]))
	for one: float in from.get("hens", []):
		hens.append(one)
	for one: Array in from.get("guests", []):
		var guest := Guest.new()
		guest.from = one[0]
		guest.to = one[1]
		guest.starts = one[2]
		guests.append(guest)
	for one: Array in from.get("bricks", []):
		bricks.append(one[0])
		peers.append(Vector2(one[1], one[2]))
	chair = from.get("chair", NAN)
	roost = from.get("roost", NAN)


func _lamp(one: Array) -> Lamp:
	var made := Lamp.new()
	made.at = one[0]
	made.from = one[1]
	made.to = one[2]
	if one.size() > 3:
		for name: String in one[3]:
			made.set(name, one[3][name])
	return made


func five() -> int:
	return bones.size() + lids.size()


func ground_at(x: float) -> StringName:
	for i in ground_to.size():
		if x < ground_to[i]:
			return ground_is[i]
	return &"grass"


## How far back something at this spot is: on the fence, up on a roof, or nought for down on the lawn.
func back_at(spot: Vector2) -> float:
	for i in ledge_high.size():
		if absf(ledge_high[i] - spot.y) < 0.03 and spot.x > ledge_from[i] - 0.1 and spot.x < ledge_to[i] + 0.1:
			return ledge_back[i]
	return 0.0


## The brick on this lid, or -1.
func brick_on(lid: int) -> int:
	return bricks.find(lid)
