class_name Pail
extends Node3D
## The bucket, hung on the rope just above him, with what he's found sticking out of the top.

const PEEP := 6

var level := 0
## Stood on the grass, not hung on the rope.
var still := false
var _tin: Node3D
var _handle: Node3D
var _in: Array[Node3D] = []
var _swing := 0.0
var _swing_way := 0.0
var _dip := 0.0


func _ready() -> void:
	set_level(0)


func set_level(now: int) -> void:
	level = now
	if _tin:
		_tin.queue_free()
		_handle.queue_free()
	_tin = Lamplight.shape("bucket%d" % level)
	add_child(_tin)
	_tin.position.y = -0.50
	_handle = Lamplight.shape("bucket_handle")
	add_child(_handle)
	_handle.position.y = -0.238


## Where a find lands.
func mouth() -> Vector3:
	return global_transform * Vector3(0, -0.20, 0)


func fill(ids: Array) -> void:
	for old in _in:
		old.queue_free()
	_in.clear()
	var shown := ids.slice(maxi(0, ids.size() - PEEP))
	for n in shown.size():
		var shape := Lamplight.shape("find_" + shown[n])
		_tin.add_child(shape)
		var turn := TAU * n / maxf(shown.size(), 1.0) + 0.6
		var out := 0.0 if shown.size() == 1 else 0.075
		shape.position = Vector3(sin(turn) * out, 0.255 + 0.03 * (n % 3), cos(turn) * out)
		shape.scale = Vector3.ONE * 0.13 / Catalogue.size(shown[n])
		shape.rotation = Vector3(0.2, turn * 0.7, 0.35 * sin(turn * 2.0))
		_in.append(shape)


func knock(much: float) -> void:
	_swing_way += much
	_dip = 0.09


func _process(delta: float) -> void:
	delta = minf(delta, 0.05)
	_swing_way += (-_swing * 46.0 - _swing_way * 1.9) * delta
	_swing += _swing_way * delta
	_dip = move_toward(_dip, 0.0, delta * 0.4)
	rotation.z = 0.0 if still else _swing
	if still:
		_handle.rotation.x = 1.25
		return
	_tin.position.y = -0.50 - _dip
	_handle.position.y = -0.238 - _dip
