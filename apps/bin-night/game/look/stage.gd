class_name Stage
extends Node3D
## Draws whatever the rules say. It knows where everything was a step ago and where it is now, and puts it
## somewhere in between, so it's smooth however fast the phone is.

## Something's happened that the sounds, the buzz and the words might want to know about.
signal heard(what: StringName, how: float)

## How far his nose and his tail come from the middle of him.
const NOSE := 0.74
const TAIL := 0.86

var garden: Garden
var night: Night
var yard: Yard
var fox: FoxView
var eye := Eye.new()
var heavens: Heavens
var bits := Bits.new()
var rings := Rings.new()
## Somewhere to look that isn't him: across, up, and how many metres wide. INF if it's him.
var glance := Vector3.INF
## The garden lights', and the moon's. A slow phone goes without.
var shadows := true
var moon_shadows := true

var people: Neighbours
var loot: LootView

var _place: Node3D
var _was := Vector2.ZERO
var _now := Vector2.ZERO
var _deep := 0.0
var _shuffle := 0.0
var _ripple := 0
var _ripples := PackedVector3Array([Vector3.ZERO, Vector3.ZERO, Vector3.ZERO, Vector3.ZERO])
var _rain_in := 0.0
var _rain: Array[MeshInstance3D] = []
var _gone := 0.0
var _party: OmniLight3D
var _time := 0.0


func _ready() -> void:
	add_child(eye)
	add_child(bits)
	add_child(rings)
	for i in 2:
		var card := QuadMesh.new()
		var sheet := Models.piece(card, Models.paint("rain", {"across": 26.0 + i * 20.0, "fast": 1.0 - i * 0.25, "much": 0.34 - i * 0.12}), false)
		sheet.visible = false
		eye.add_child(sheet)
		_rain.append(sheet)


## Puts a garden up. The same one again is left standing, and only the things that move are put back.
func show_garden(which: Garden) -> void:
	if garden != which or not yard:
		garden = which
		if _place:
			_place.queue_free()
			remove_child(_place)
		_place = Node3D.new()
		add_child(_place)
		move_child(_place, 0)
		heavens = Heavens.new(which.rain)
		_place.add_child(heavens)
		yard = Yard.new(which)
		_place.add_child(yard)
		people = Neighbours.new(yard)
		_place.add_child(people)
		people.woofed.connect(func() -> void: heard.emit(&"woof", 1.0))
		_party_lights()
	eye.garden_wide = which.wide
	eye.jump()
	_gone = 0.0
	for sheet in _rain:
		sheet.visible = which.rain


func _party_lights() -> void:
	_party = null
	if not garden.music:
		return
	var x := 4.0
	while x < garden.wide - 3.0:
		yard.put("bits", "string", Vector3(x + 1.0, 2.75, -1.55), false)
		if roundi(x) % 4 == 0:
			yard.put("bits", "pole", Vector3(x, -0.45, -1.55))
		x += 2.0
	_party = OmniLight3D.new()
	_party.omni_range = 9.0
	_party.light_energy = 0.9
	_party.position = Vector3(12.0, 2.6, 0.4)
	_place.add_child(_party)


## A new go.
func begin(at: Night) -> void:
	show_garden(at.garden)
	night = at
	_was = Vector2(at.x, at.y)
	_now = _was
	_deep = at.back
	_shuffle = 0.0
	people.begin(at)
	for one: Node in [fox, loot]:
		if is_instance_valid(one):
			one.queue_free()
	fox = FoxView.new()
	_place.add_child(fox)
	loot = LootView.new(self)
	_place.add_child(loot)


## Call it just before each step of the rules, and `stepped` just after.
func before_step() -> void:
	_was = _now
	people.before_step(night)


func stepped() -> void:
	_now = Vector2(night.x, night.y)
	for event in night.heard:
		_hear(event[0], event[1])


func where() -> Vector3:
	return fox.position


## ---- What just happened ----


func _hear(what: StringName, how: float) -> void:
	var feet := Vector3(_now.x, _now.y, -_deep)
	var step := String(what).ends_with(" step")
	var ground := StringName(String(what).trim_suffix(" step"))
	if step or Loud.LAND.has(ground):
		_footfall(ground, how, feet, step)
	match what:
		&"cat":
			for cat in people.cats:
				if absf(cat.position.x - _now.x) < 1.6:
					cat.cross = 2.5
			rings.ring(feet + Vector3(0.0, 0.3, 0.1), how)
		&"hen":
			for hen in people.hens:
				if absf(hen.position.x - _now.x) < 1.6:
					hen.cross = 3.0
					bits.throw(&"feather", hen.position + Vector3(0.0, 0.3, 0.0), 9)
					rings.ring(hen.position + Vector3(0.0, 0.3, 0.2), how, true)
		&"bark":
			for i in people.dogs.size():
				if night.dog_awake[i] > 0.0:
					people.dogs[i].bark()
			eye.shake(0.5)
		&"pigeons":
			people.pigeons.gone = true
			bits.throw(&"feather", people.pigeons.position + Vector3(0.0, 0.4, 0.0), 10)
		&"brick":
			for i in night.rocking.size():
				if night.rocking[i] < 0.0 and night.peering > Watch.PEERS - 0.1 and night.peering_at == garden.peers[i]:
					var at := loot.brick_lands(i)
					bits.throw(&"brick", at, 9)
					rings.ring(at + Vector3(0.0, 0.2, 0.2), how, true)
			eye.shake(0.6)
		&"lid", &"bone", &"shoe":
			loot.took(what, feet)
	heard.emit(what, how)


func _footfall(ground: StringName, how: float, feet: Vector3, step: bool) -> void:
	if not step:
		fox.land(clampf(how / maxf(Loud.LAND[ground], 1.0) * 7.0, 1.0, 9.0))
	rings.ring(feet + Vector3(0.0, 0.12, 0.3), how, night.noise >= Loud.WAKE and how > 5.0)
	var many := (1 if step else 7) if not night.sneaking else 0
	match ground:
		&"grass", &"planter", &"cans":
			bits.throw(&"grass", feet, many)
		&"gravel":
			bits.throw(&"gravel", feet, many + 1 if many else 0)
		&"water", &"puddle":
			_splash(feet, 3 if step else 16)
		&"trampoline":
			for i in yard.mats.size():
				_bounce(yard.mats[i], how)
		_:
			bits.throw(&"dust", feet, many)


func _splash(feet: Vector3, many: int) -> void:
	bits.throw(&"splash", Vector3(feet.x, 0.0, feet.z), many)
	_ripples[_ripple] = Vector3(feet.x, feet.z, 0.01)
	_ripple = (_ripple + 1) % 4


func _bounce(mat: Node3D, how: float) -> void:
	if not mat.has_meta(&"high"):
		mat.set_meta(&"high", mat.position.y)
	var high: float = mat.get_meta(&"high")
	var tween := create_tween()
	tween.tween_property(mat, "position:y", high - clampf(how * 0.02, 0.05, 0.28), 0.06).set_ease(Tween.EASE_OUT)
	tween.tween_property(mat, "position:y", high, 0.55).set_trans(Tween.TRANS_ELASTIC).set_ease(Tween.EASE_OUT)


## ---- Every frame ----


## `part` is how far it's got into the next step. Nothing moves on if it's `held`.
func draw(part: float, delta: float, held := false) -> void:
	_time += delta
	if night:
		_draw_fox(part, delta, held)
		people.shadows = shadows
		people.draw(night, fox.position, part, delta)
		loot.draw(night, delta)
	_draw_weather(delta)
	heavens.moon.shadow_enabled = moon_shadows
	heavens.follow(eye)


func _draw_fox(part: float, delta: float, held: bool) -> void:
	var at := _was.lerp(_now, clampf(part, 0.0, 1.0))
	if night.over == Night.Over.AWAY:
		_gone += delta
		at = _over_the_fence(at)
	elif night.over != Night.Over.NOT_YET:
		# Seen in the middle of a jump, he still comes down.
		_gone += delta
		at.y = maxf(_floor_under(at), at.y + night.vy * _gone * 0.5 - 9.0 * _gone * _gone)
	_deep = lerpf(_deep, _how_deep(), 1.0 - exp(-delta * 13.0))
	_shuffle = lerpf(_shuffle, _room_for_his_nose(at), 1.0 - exp(-delta * 16.0))
	fox.position = Vector3(at.x + _shuffle, at.y - loot.sunk(night), -_deep)
	fox.going = Vector2(night.vx, night.vy) if not held else Vector2.ZERO
	if night.over == Night.Over.AWAY:
		fox.going = Vector2(4.1, 5.0 - _gone * 11.0)
	elif night.over != Night.Over.NOT_YET:
		fox.going = Vector2.ZERO
	fox.facing = night.facing
	fox.sneaking = night.sneaking
	fox.flying = night.on == &"" and night.climb < 0.0
	if night.over == Night.Over.AWAY:
		fox.flying = _gone < 0.9
	elif night.over != Night.Over.NOT_YET:
		fox.flying = at.y > _floor_under(at) + 0.02
	fox.climbing = night.climb
	fox.busy = night.prising > 0.0
	fox.hidden = night.hidden
	fox.scared = night.seen + float(Watch.any_lit(night)) * 0.3 + float(night.noise > 50.0)
	fox.look_at_this = people.worry(night)
	var lawn: ShaderMaterial = Paints.pot("lawn")
	lawn.set_shader_parameter(&"fox", fox.position)
	_aim(at, delta)


func _aim(at: Vector2, delta: float) -> void:
	if glance != Vector3.INF:
		eye.look(Vector2(glance.x, glance.y), glance.z, delta, 12.0)
	elif night.over == Night.Over.NOT_YET:
		eye.follow(at, night.facing, fox.going, night.sneaking, delta)
	else:
		eye.look(Vector2(at.x if night.over == Night.Over.AWAY else _trouble(), maxf(at.y, 0.6)), 4.6, delta, 3.0)


## Where the shouting's coming from.
func who_shouted() -> Vector3:
	match night.seen_by:
		Night.By.DOG:
			return people.nearest_dog(night.x) + Vector3(0.0, 1.0, 0.0)
		Night.By.CHAIR:
			return Vector3(garden.chair, 1.5, -0.7)
		Night.By.GUEST:
			return people.nearest_guest(night.x) + Vector3(0.0, 1.9, 0.0)
	var window := people.at_window()
	return window + Vector3(0.0, 0.3, 0.0) if window != Vector3.INF else Vector3(night.x, 3.0, 0.0)


## One small thing in every kind of paint there is, right in front of the camera.
func one_of_each() -> Node3D:
	var tray := Node3D.new()
	eye.add_child(tray)
	var card := QuadMesh.new()
	card.size = Vector2(0.05, 0.05)
	var paints: Array[String] = ["solid", "leaf", "cloth", "pane", "room", "window", "drape", "water", "puddle", "glow", "beam", "pool", "ring", "rain", "sky", "ground", "furry"]
	for i in paints.size():
		var piece := Models.piece(card, Models.paint(paints[i]))
		piece.position = Vector3(i * 0.06 - 0.5, 0.0, -4.0)
		tray.add_child(piece)
	var lamp := SpotLight3D.new()
	lamp.shadow_enabled = true
	lamp.light_energy = 0.05
	tray.add_child(lamp)
	return tray


## Up and over the last fence, and away.
func _over_the_fence(at: Vector2) -> Vector2:
	var t := minf(_gone, 1.6)
	var up := 0.0
	if t < 0.9:
		up = maxf(0.0, sin(t / 0.9 * PI)) * 2.35
	return Vector2(at.x + t * 3.2, maxf(up, at.y * (1.0 - t * 2.0)))


## The top of whatever he's over.
func _floor_under(at: Vector2) -> float:
	var best := 0.0
	for i in garden.solid_high.size():
		if garden.solid_high[i] < at.y + 0.1 and at.x > garden.solid_from[i] - 0.15 and at.x < garden.solid_to[i] + 0.15:
			best = maxf(best, garden.solid_high[i])
	for i in garden.ledge_high.size():
		if garden.ledge_high[i] < at.y + 0.1 and at.x > garden.ledge_from[i] - 0.1 and at.x < garden.ledge_to[i] + 0.1:
			best = maxf(best, garden.ledge_high[i])
	return best


func _trouble() -> float:
	if night.seen_by == Night.By.DOG:
		return lerpf(night.x, people.dogs[0].position.x, 0.5) if people.dogs.size() == 1 else night.x
	return night.x


## The rules stop him by his shoulders, and his nose sticks out a good bit further. So up against something he
## stands back from it, and a little way out from anything behind his tail.
func _room_for_his_nose(at: Vector2) -> float:
	if night.climb >= 0.0 or _deep > 0.6 or night.over == Night.Over.AWAY:
		return 0.0
	var way := float(night.facing)
	var ahead := INF
	var behind := INF
	for i in garden.solid_high.size():
		if garden.solid_high[i] < at.y + Moves.KERB:
			continue
		var right := garden.solid_from[i] - at.x
		var left := at.x - garden.solid_to[i]
		if right > 0.0 or left > 0.0:
			var gap := maxf(right, left)
			if (right > 0.0) == (way > 0.0):
				ahead = minf(ahead, gap)
			else:
				behind = minf(behind, gap)
	if ahead < NOSE:
		return -way * (NOSE - ahead)
	return way * minf(clampf(TAIL - behind, 0.0, 0.24), ahead - NOSE)


## Up on something a way back, he's further off. He starts going back while he's still in the air.
func _how_deep() -> float:
	if night.climb >= 0.0:
		return night.climb_back
	if night.on != &"":
		return night.back
	if night.vy > 4.5:
		return 0.0
	var best := 0.0
	var high := -1.0
	for i in garden.ledge_high.size():
		if garden.ledge_high[i] > high and night.y > garden.ledge_high[i] - 0.15 and night.x > garden.ledge_from[i] - 0.4 and night.x < garden.ledge_to[i] + 0.4 and night.drop <= 0.0:
			high = garden.ledge_high[i]
			best = garden.ledge_back[i]
	for i in garden.solid_high.size():
		if garden.solid_high[i] > high and night.y > garden.solid_high[i] - 0.15 and night.x > garden.solid_from[i] - 0.3 and night.x < garden.solid_to[i] + 0.3:
			high = garden.solid_high[i]
			best = 0.0
	return best


func _draw_weather(delta: float) -> void:
	for i in 4:
		if _ripples[i].z > 0.0:
			_ripples[i].z += delta
			if _ripples[i].z > 2.0:
				_ripples[i].z = 0.0
	for pond in yard.ponds:
		pond.set_shader_parameter(&"ripple", _ripples)
	if _party:
		_party.light_color = Color.from_hsv(fposmod(_time * 0.07, 1.0), 0.55, 1.0)
		_party.position.x = clampf(eye.position.x, 5.0, garden.wide - 4.0)
		_party.light_energy = 0.55 + 0.25 * absf(sin(_time * TAU))
	if not garden.rain:
		return
	var across := eye.across()
	for i in _rain.size():
		var far := eye.position.z - 1.0 + i * 2.5
		var high := 2.0 * far * tan(deg_to_rad(eye.fov) * 0.5) * 1.1
		var shape := get_viewport().get_visible_rect().size
		_rain[i].position = Vector3(0.0, 0.0, -far)
		_rain[i].scale = Vector3(high * shape.x / shape.y, high, 1.0)
	_rain_in -= delta
	if _rain_in <= 0.0:
		_rain_in = 0.05
		bits.throw(&"rain", Vector3(eye.position.x + randf_range(-0.5, 0.5) * across, 0.02, randf_range(-1.4, 1.4)), 2)
