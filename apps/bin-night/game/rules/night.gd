class_name Night
extends RefCounted
## One go at one garden. The fox, the lights, the noise, the dogs and everybody else, a thirtieth of a second
## at a time. No pictures, no sound, and no clock or luck of its own, so the same presses always end the same.
##
## How he moves is in `Moves`, and who notices him is in `Watch`.

const STEP := 1.0 / 30.0

## How it ended. AWAY's the good one.
enum Over { NOT_YET, AWAY, SEEN, CAUGHT }
## Who it was that saw him.
enum By { NOBODY, WINDOW, GUEST, CHAIR, BRICK, DOG }

var garden: Garden
## Two on a slow night: lights and people take this many times as long.
var patience := 1.0
## Hop for me.
var hops := false

var x := 0.9
var y := 1.75
var vx := 0.0
var vy := 0.0
var facing := 1
var sneaking := false
var hidden := false
## What he's standing on. Nothing, if he's in the air.
var on := &"fence"
## How far back he is: up on the fence, or the roof, or down on the lawn.
var back := 0.0

## From nought to one while he's pulling himself up, and -1 when he isn't.
var climb := -1.0
var climb_from := Vector2.ZERO
var climb_to := Vector2.ZERO
var climb_on := &""
var climb_back := 0.0
## Presses a moment too early or too late still count.
var early := 0.0
var late := 0.0
var held := false
var drop := 0.0

var noise := 0.0
var quiet_for := 0.0
var pace := 0.0

## For each light, how nearly it's seen something, and how long it'll stay on.
var feel := PackedFloat64Array()
var lit := PackedFloat64Array()
var watching := 0.0
var coming := 0.0
var seen := 0.0
var seen_by := By.NOBODY
## Which way the brick's gone: 0 it's on the lid, more while it's rocking, -1 once it's landed.
var rocking := PackedFloat64Array()
## How long he'll go on looking at where the brick came from.
var peering := 0.0
var peering_at := Vector2.ZERO
## How long she'll be awake in her deckchair.
var stirred := 0.0

## A bit for each one that's been had.
var bones_had := 0
var lids_open := 0
var shoe := false
var got := 0
var prising := 0.0

var dog_x := PackedFloat64Array()
var dog_awake := PackedFloat64Array()
var cat_cross := 0.0
var hen_cross := 0.0
var pigeons_gone := false

var time := 0.0
var lights_set_off := 0
## The dog, or her in the deckchair, or the pigeons.
var woken := false
var over := Over.NOT_YET

## What's happened in this step: [what, how loud]. For whoever's drawing it.
var heard: Array[Array] = []


func _init(at: Garden) -> void:
	garden = at
	feel.resize(at.lamps.size())
	lit.resize(at.lamps.size())
	rocking.resize(at.bricks.size())
	for dog in at.dogs:
		dog_x.append(dog.x)
		dog_awake.append(0.0)
	if at.sat_up:
		watching = Watch.STAYS


## `go` is -1, 0 or 1.
func step(go: float, sneak: bool, jump: bool) -> void:
	if over != Over.NOT_YET:
		return
	time += STEP
	heard.clear()
	Moves.step(self, go, sneak, jump)
	_things()
	_quieten()
	Watch.step(self)
	if over == Over.NOT_YET and x > garden.wide - 0.5:
		over = Over.AWAY


func bang(what: StringName, how: float) -> void:
	if garden.rain and how < Loud.DRIP:
		how = minf(how, 0.3)
	if not garden.music:
		noise = minf(100.0, noise + how)
		quiet_for = 0.0
	if how > 0.25:
		heard.append([what, how])


## The bin he's on top of that's still shut, by its place in `lids`, or -1.
func bin_under() -> int:
	if on != &"bin":
		return -1
	return _shut_bin_at(x)


func _shut_bin_at(at: float) -> int:
	for i in garden.lids.size():
		var which := garden.lids[i]
		if not lids_open & 1 << i and at + Moves.HALF > garden.solid_from[which] and at - Moves.HALF < garden.solid_to[which]:
			return i
	return -1


## He's come down hard on one.
func landed_on_bin() -> void:
	var lid := _shut_bin_at(x)
	if lid < 0:
		return
	var brick := garden.brick_on(lid)
	if brick >= 0 and rocking[brick] >= 0.0:
		_push(brick)
		return
	_open(lid)
	heard.append([&"lid", 1.0])


func _open(lid: int) -> void:
	lids_open |= 1 << lid
	got += 1
	heard.append([&"bone", 1.0])


func _push(brick: int) -> void:
	if rocking[brick] == 0.0:
		rocking[brick] = Watch.ROCKS
		heard.append([&"push", 1.0])


func _things() -> void:
	var lid := bin_under()
	if sneaking and lid >= 0 and absf(vx) < 0.1:
		var brick := garden.brick_on(lid)
		if brick < 0 or rocking[brick] <= 0.0:
			prising += STEP
		if prising > 0.9:
			prising = 0.0
			if brick >= 0 and rocking[brick] == 0.0:
				_push(brick)
			else:
				_open(lid)
	else:
		prising = 0.0
	for i in garden.bones.size():
		if bones_had & 1 << i:
			continue
		var bone := garden.bones[i]
		if absf(bone.x - x) < 0.6 and absf(bone.y - y - 0.15) < 0.65:
			bones_had |= 1 << i
			got += 1
			heard.append([&"bone", 1.0])
	if not shoe and absf(garden.shoe.x - x) < 0.6 and absf(garden.shoe.y - y) < 0.6:
		shoe = true
		heard.append([&"shoe", 1.0])
	_cats()
	_hens()
	hidden = false
	if y < 0.3 and (sneaking or absf(vx) < 0.3):
		for bit in garden.cover:
			if x > bit.x and x < bit.y:
				hidden = true


func _cats() -> void:
	cat_cross = maxf(0.0, cat_cross - STEP)
	if cat_cross > 0.0 or back <= 0.0:
		return
	for cat in garden.cats:
		if absf(cat.x - x) < 0.62 and absf(cat.y - y) < 0.55:
			cat_cross = 3.0
			bang(&"cat", Loud.CAT)
			vy = 5.0
			vx = -facing * 4.0
			on = &""
			return


## Creep past and they'll let you. Anything quicker sets them off.
func _hens() -> void:
	hen_cross = maxf(0.0, hen_cross - STEP)
	if hen_cross > 0.0 or y > 0.7:
		return
	if absf(vx) + absf(vy) * 0.5 < 1.8:
		return
	for hen in garden.hens:
		if absf(hen - x) < 0.85:
			hen_cross = 3.0
			bang(&"hen", Loud.HEN)
			return


func _quieten() -> void:
	quiet_for += STEP
	if quiet_for > 0.35:
		noise = maxf(0.0, noise - 17.0 * STEP)


func five() -> int:
	return garden.five()


## Whether anybody's any the wiser.
func nobody_knew() -> bool:
	return lights_set_off == 0 and not woken


func paws() -> int:
	if over != Over.AWAY:
		return 0
	return int(got >= 3) + int(got >= five()) + int(got >= five() and nobody_knew())


## Another one just like it, for trying something out.
func copy() -> Night:
	var made := Night.new(garden)
	made.patience = patience
	made.hops = hops
	made.x = x
	made.y = y
	made.vx = vx
	made.vy = vy
	made.facing = facing
	made.sneaking = sneaking
	made.hidden = hidden
	made.on = on
	made.back = back
	made.climb = climb
	made.climb_from = climb_from
	made.climb_to = climb_to
	made.climb_on = climb_on
	made.climb_back = climb_back
	made.early = early
	made.late = late
	made.held = held
	made.drop = drop
	made.noise = noise
	made.quiet_for = quiet_for
	made.pace = pace
	made.watching = watching
	made.coming = coming
	made.seen = seen
	made.seen_by = seen_by
	made.peering = peering
	made.peering_at = peering_at
	made.stirred = stirred
	made.bones_had = bones_had
	made.lids_open = lids_open
	made.shoe = shoe
	made.got = got
	made.prising = prising
	made.cat_cross = cat_cross
	made.hen_cross = hen_cross
	made.pigeons_gone = pigeons_gone
	made.time = time
	made.lights_set_off = lights_set_off
	made.woken = woken
	made.over = over
	made.feel = feel.duplicate()
	made.lit = lit.duplicate()
	made.rocking = rocking.duplicate()
	made.dog_x = dog_x.duplicate()
	made.dog_awake = dog_awake.duplicate()
	return made
