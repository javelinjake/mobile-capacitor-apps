class_name PigeonsView
extends Node3D
## Six of them on the roof. They all go at once.

const MANY := 6

var gone := false

var _birds: Array[Puppet] = []
var _speeds := PackedVector3Array()
var _waits := PackedFloat32Array()
var _time := 0.0


func _ready() -> void:
	for i in MANY:
		var bird := Puppet.new("pigeon", "pigeon")
		bird.scale = Vector3.ONE * randf_range(1.2, 1.4)
		bird.position = Vector3((i - 2.5) * 0.52 + randf_range(-0.1, 0.1), 0.0, randf_range(-0.25, 0.3))
		bird.rotation.y = 0.0 if i % 2 else PI
		add_child(bird)
		_birds.append(bird)
		_speeds.append(Vector3(randf_range(-1.6, 2.6), randf_range(3.0, 4.2), randf_range(-0.5, 1.0)))
		_waits.append(randf_range(0.0, 0.35))


func _process(delta: float) -> void:
	_time += delta
	for i in MANY:
		var bird := _birds[i]
		if not bird.visible:
			continue
		var up := 0.0
		if gone:
			_waits[i] -= delta
			if _waits[i] < 0.0:
				up = 1.0
				_speeds[i].y = move_toward(_speeds[i].y, 1.6, delta * 1.5)
				bird.position += _speeds[i] * delta
				bird.rotation.y = lerp_angle(bird.rotation.y, 0.0 if _speeds[i].x > 0.0 else PI, delta * 6.0)
				if bird.position.y > 9.0:
					bird.visible = false
		var t := _time + i * 1.7
		bird.bend(&"head", 0.15 * sin(t * 2.0) - 0.5 * maxf(0.0, sin(t * 0.9) - 0.6) * (1.0 - up), 0.6 * sin(floorf(t * 1.1) * 1.9) * (1.0 - up))
		for side in 2:
			var way := 1.0 if side == 0 else -1.0
			bird.turn("wing_r" if side == 0 else "wing_l", Basis(Vector3.RIGHT, -way * up * (1.3 + 1.0 * sin(_time * 40.0 + i))) * Basis(Vector3.UP, way * up * 0.9))
		bird.root = Transform3D(Basis(Vector3.BACK, 0.45 * up), Vector3.ZERO)
		bird.solve()
		bird.show_pose()
