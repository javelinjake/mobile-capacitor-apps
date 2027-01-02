class_name LootView
extends Node3D
## What he's come for: the bones lying about, what's in the bins, and somebody's shoe. And the bin lids, and
## the bricks on them.

const FLIES := 0.28

var _stage: Stage
var _bones: Array[Node3D] = []
var _shoe: Node3D
var _shoe_mesh: MeshInstance3D
var _had := 0
var _open := 0
var _lids: Dictionary[int, float] = {}
var _lid_speed: Dictionary[int, float] = {}
var _time := 0.0
var _flying: Array[Dictionary] = []
var _bricks_gone: Array[bool] = []


func _init(stage: Stage) -> void:
	_stage = stage


func _ready() -> void:
	var garden := _stage.garden
	for bone in garden.bones:
		_bones.append(_lay("bone", Vector3(bone.x, bone.y + 0.16, -garden.back_at(bone) + 0.05), Color("ffd98a"), 1.25))
	_shoe = _lay("shoe_%d" % garden.no, Vector3(garden.shoe.x, garden.shoe.y + 0.10, -garden.back_at(garden.shoe) + 0.10), Color("9fb4ff"), 1.45)
	_shoe_mesh = _shoe.get_child(0)
	for which in garden.lids:
		_lids[which] = 0.0
		_lid_speed[which] = 0.0
	var yard := _stage.yard
	for i in yard.suppers.size():
		yard.suppers[i].visible = true
	for i in yard.bricks.size():
		_bricks_gone.append(false)
		var at := (garden.solid_from[garden.lids[garden.bricks[i]]] + garden.solid_to[garden.lids[garden.bricks[i]]]) * 0.5
		yard.bricks[i].position = Vector3(at, garden.solid_high[garden.lids[garden.bricks[i]]], 0.06)
		yard.bricks[i].rotation = Vector3(0.0, 0.3, 0.0)


func _lay(shape: String, at: Vector3, tone: Color, size: float) -> Node3D:
	var made := Node3D.new()
	made.position = at
	var model := Paints.piece("bits", shape)
	model.scale = Vector3.ONE * size
	made.add_child(model)
	var halo := LampView.glow(tone, 1.15, 0.34)
	halo.position.z = -0.12
	made.add_child(halo)
	add_child(made)
	return made


## How far down he is, if he's standing on a bin with its lid up.
func sunk(night: Night) -> float:
	if night.on != &"bin":
		return 0.0
	for i in night.garden.lids.size():
		var which := night.garden.lids[i]
		if night.lids_open & 1 << i and night.x > night.garden.solid_from[which] - 0.2 and night.x < night.garden.solid_to[which] + 0.2:
			return 0.07
	return 0.0


func draw(night: Night, delta: float) -> void:
	_time += delta
	for i in _bones.size():
		var bone := _bones[i]
		if night.bones_had & 1 << i:
			if bone.visible and not _had & 1 << i:
				_had |= 1 << i
				_fly(bone, "bone")
			continue
		bone.get_child(0).rotation = Vector3(0.0, sin(_time * 1.1 + i) * 0.35, 0.0)
		bone.get_child(0).position.y = 0.025 * sin(_time * 2.2 + i * 1.3)
	if night.shoe and _shoe.visible and not _had & 1 << 30:
		_had |= 1 << 30
		_fly(_shoe, "shoe_%d" % night.garden.no)
	_draw_lids(night, delta)
	_draw_bricks(night, delta)
	_carry(delta)


func _fly(what: Node3D, shape: String) -> void:
	_flying.append({"node": what, "from": what.position, "shape": shape, "t": 0.0})


## Into his mouth it goes. The last thing he picked up is what he's carrying.
func _carry(delta: float) -> void:
	for one: Dictionary in _flying.duplicate():
		one.t += delta / FLIES
		var node: Node3D = one.node
		var mouth := _stage.fox.puppet.to_global(_stage.fox.puppet.follow(&"head", Vector3(0.545, 0.496, 0.0)))
		var k := clampf(one.t, 0.0, 1.0)
		node.global_position = (one.from as Vector3).lerp(mouth, k) + Vector3(0.0, sin(k * PI) * 0.35, 0.0)
		node.scale = Vector3.ONE * lerpf(1.0, 0.75, k)
		if one.t >= 1.0:
			node.visible = false
			_flying.erase(one)
			_stage.fox.carry(one.shape)
			_stage.bits.throw(&"spark", mouth, 5)


## Something's been had: there's a bit of a show.
func took(what: StringName, at: Vector3) -> void:
	if what == &"lid":
		_stage.eye.shake(0.35)
		_stage.bits.throw(&"crumb", at + Vector3(0.0, 0.1, 0.1), 12)


func _draw_lids(night: Night, delta: float) -> void:
	var under := night.bin_under()
	for i in night.garden.lids.size():
		var which := night.garden.lids[i]
		var open := night.lids_open & 1 << i != 0
		if open and not _open & 1 << i:
			_open |= 1 << i
			_lid_speed[which] = -16.0
			var box := _stage.yard.suppers[i]
			box.visible = false
			var bone := _lay("bone", box.position, Color("ffd98a"), 1.25)
			_fly(bone, "bone")
		var to := -0.13
		if open:
			to = -1.95
		elif i == under and night.prising > 0.0:
			to = -0.13 - 0.20 * night.prising - 0.06 * sin(_time * 30.0)
		_lid_speed[which] += ((to - _lids[which]) * 120.0 - _lid_speed[which] * 11.0) * delta
		_lids[which] = clampf(_lids[which] + _lid_speed[which] * delta, -2.2, 0.0)
		_stage.yard.lids[which].rotation.x = _lids[which]


func _draw_bricks(night: Night, delta: float) -> void:
	for i in _stage.yard.bricks.size():
		var brick := _stage.yard.bricks[i]
		if _bricks_gone[i]:
			brick.position.y = maxf(0.0, brick.position.y - delta * 6.0)
			continue
		if night.rocking[i] > 0.0:
			var k := 1.0 - night.rocking[i] / Watch.ROCKS
			var middle := (night.garden.solid_from[night.garden.lids[night.garden.bricks[i]]] + night.garden.solid_to[night.garden.lids[night.garden.bricks[i]]]) * 0.5
			brick.position.z = lerpf(0.10, 0.40, minf(1.0, k * 3.0))
			brick.position.x = middle
			brick.rotation.x = sin(_time * (9.0 + k * 9.0)) * 0.20 * (0.4 + k)


## Where it ends up, in bits.
func brick_lands(i: int) -> Vector3:
	_bricks_gone[i] = true
	var brick := _stage.yard.bricks[i]
	brick.position = Vector3(brick.position.x, 0.0, 0.72)
	brick.rotation = Vector3(0.0, 0.8, 0.0)
	return brick.position
