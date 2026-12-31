class_name Moves
## Everything they can do, worked out rather than recorded: each fills in a pose from where they are in the move.

const LONG := 0.978


static func _wave(t: float) -> float:
	return sin(t * TAU)


## Breathing, looking about, and leaning on the spade.
static func stand(pose: Pose, time: float, side: float) -> void:
	var breath := _wave(time * 0.28)
	pose.hip = Vector3(0.02 * _wave(time * 0.09), Pose.TALL - 0.008 + breath * 0.006, 0)
	pose.lean = Vector3(0.03 + breath * 0.012, 0, 0.03 * _wave(time * 0.09))
	var glance := smoothstep(0.55, 0.75, _wave(time * 0.071 + 0.3)) - smoothstep(0.6, 0.8, _wave(time * 0.053 + 0.7))
	pose.head = Vector3(-0.04 + breath * 0.015, glance * 0.55, 0.04 * _wave(time * 0.12))
	pose.feet = [Vector3(0.11, 0, 0.02), Vector3(-0.11, 0, 0.03)]
	pose.toes = [0.0, 0.0]
	pose.spade = Transform3D(Basis(Vector3.RIGHT, 0.12) * Basis(Vector3.BACK, -side * 0.10), Vector3(side * 0.34, 0.0, 0.20))
	var on := 0 if side > 0 else 1
	pose.grip = [1.0 if on == 0 else 0.0, 1.0 if on == 1 else 0.0]
	pose.holds = [0.975, 0.975]
	pose.hands[1 - on] = Vector3(-side * 0.33, 0.50 + breath * 0.008, 0.05)
	pose.squash = 0.0
	pose.eyes = 0.0
	pose.mouth = 0


## `step` counts strides; `fast` is 0 to 1.
static func walk(pose: Pose, step: float, fast: float, side: float) -> void:
	var bounce := absf(_wave(step))
	pose.hip = Vector3(0, Pose.TALL - 0.045 + bounce * 0.045, 0)
	pose.lean = Vector3(0.10 + fast * 0.10, _wave(step) * 0.16, 0)
	pose.head = Vector3(-0.08, -_wave(step) * 0.10, 0)
	for n in 2:
		var at := step + n * 0.5
		var swing := _wave(at)
		var up := maxf(0.0, cos(at * TAU))
		pose.feet[n] = Vector3(0.09 - n * 0.18, up * 0.12, swing * (0.14 + fast * 0.08))
		pose.toes[n] = -swing * 0.45 * (1.0 - up) + up * 0.35
		pose.hands[n] = Vector3((0.30 - n * 0.60), 0.56 + absf(swing) * 0.04, 0.05 - swing * 0.20)
	# The spade goes over his shoulder.
	pose.spade = Transform3D(Basis(Vector3.RIGHT, 2.35) * Basis(Vector3.BACK, 0.12 * side), Vector3(side * 0.22, 1.42 + bounce * 0.03, -0.48))
	var on := 0 if side > 0 else 1
	pose.grip = [1.0 if on == 0 else 0.0, 1.0 if on == 1 else 0.0]
	pose.holds = [0.86, 0.86]
	pose.squash = 0.0
	pose.eyes = 0.0
	pose.mouth = 0


## `turn` goes from 0, when the spade's all the way in, round to 1, when it's in again. `aim` is where he's digging.
static func dig(pose: Pose, turn: float, aim: Vector3, side: float, count: int) -> void:
	var chest := Vector3(0, 0.80, 0.05)
	var way := (aim - chest)
	var far := way.length()
	way = way / maxf(far, 0.01)
	var level := clampf(1.0 - absf(way.y), 0.0, 1.0)
	# In, prise it loose, throw it out, wind up, in.
	var prise := smoothstep(0.02, 0.24, turn) * (1.0 - smoothstep(0.42, 0.72, turn))
	var out := smoothstep(0.16, 0.50, turn) * (1.0 - smoothstep(0.86, 1.0, turn) * smoothstep(0.86, 1.0, turn))
	var toss := smoothstep(0.24, 0.46, turn) * (1.0 - smoothstep(0.50, 0.78, turn))
	var tip := chest + way * (clampf(far, 0.55, 1.30) + 0.05 - out * 0.38) + Vector3(side * 0.05, toss * 0.20, 0)
	var home := Vector3(side * lerpf(0.10, 0.31, level), 0.98 + way.y * 0.25, 0.16 - level * 0.20)
	var shaft := (home - tip).normalized()
	var face := (Vector3.UP * (level + 0.15) + Vector3.BACK * (1.0 - level) * (1.0 if way.y < 0.0 else -0.4))
	face = (face - shaft * face.dot(shaft)).normalized()
	var across := shaft.cross(face)
	var hold := Basis(across, shaft, face)
	hold = Basis(across, -prise * 0.55 * (1.0 if way.y < 0.3 else -0.5)) * hold
	pose.spade = Transform3D(hold.orthonormalized(), tip)
	pose.grip = [1.0, 1.0]
	# The hand nearer us goes low on the shaft, so you can see it.
	pose.holds[0] = 0.44 if side > 0 else 0.97
	pose.holds[1] = 0.97 if side > 0 else 0.44
	var push := 1.0 - smoothstep(0.0, 0.35, turn) + smoothstep(0.86, 1.0, turn)
	var down := clampf(-way.y, 0.0, 1.0)
	pose.hip = Vector3(0, Pose.TALL - 0.07 - push * 0.07 * (0.4 + down) + toss * 0.05, -0.04 + push * 0.06)
	pose.lean = Vector3(0.16 + down * 0.26 + push * 0.20 - toss * 0.26 - maxf(way.y, 0.0) * 0.45, -side * (0.12 - toss * 0.5), side * toss * 0.10)
	pose.head = Vector3(0.10 + down * 0.30 - maxf(way.y, 0.0) * 0.6 - toss * 0.15, side * toss * 0.2, 0)
	pose.feet = [Vector3(0.15, 0, 0.09 * side), Vector3(-0.15, 0, -0.09 * side)]
	pose.toes = [0.0, 0.0]
	pose.squash = push * 0.05 - toss * 0.03
	pose.eyes = -0.75 * push if count % 3 == 0 else -0.25 * push
	pose.mouth = 2


## Hand over hand up the rope, feet on the wall.
static func climb(pose: Pose, step: float, side: float) -> void:
	pose.hip = Vector3(0, Pose.TALL + 0.03 * absf(_wave(step)), 0)
	pose.lean = Vector3(-0.06, _wave(step) * 0.14, _wave(step) * 0.06)
	pose.head = Vector3(-0.35, 0, 0)
	for n in 2:
		var at := step + n * 0.5
		var swing := _wave(at)
		pose.hands[n] = Vector3(0.02, 1.32 + swing * 0.15, 0.20)
		pose.feet[n] = Vector3(0.09 - n * 0.18, 0.12 - swing * 0.09, 0.10)
		pose.toes[n] = 0.5
	_stow(pose, side)
	pose.squash = -0.03
	pose.eyes = 0.2
	pose.mouth = 2


## One hand on the rope and one foot in the loop, being wound up.
## Boots against the wall, for digging half way up one.
static func brace(pose: Pose, side: float) -> void:
	var up := 0 if side > 0 else 1
	pose.feet[up] = Vector3(0.20 * side, 0.26, 0.10)
	pose.feet[1 - up] = Vector3(-0.17 * side, 0.08, -0.06)
	pose.toes = [0.5, 0.5]


static func ride(pose: Pose, time: float, side: float) -> void:
	var sway := _wave(time * 0.35)
	pose.hip = Vector3(0, Pose.TALL + 0.02, 0)
	pose.lean = Vector3(-0.05, 0.12 * sway, 0.05 * sway)
	pose.head = Vector3(-0.22 + 0.08 * _wave(time * 0.21), 0.35 * _wave(time * 0.13), 0)
	var up := 0 if side > 0 else 1
	pose.hands[up] = Vector3(0.04 * side, 1.40, 0.18)
	pose.hands[1 - up] = Vector3(-side * 0.32, 0.55 + 0.03 * sway, 0.05)
	pose.feet[up] = Vector3(0.09 * side, 0.10, 0.10)
	pose.feet[1 - up] = Vector3(-0.09 * side, -0.02 + 0.02 * sway, -0.05 - 0.05 * sway)
	pose.toes = [0.15, 0.35]
	_stow(pose, side)
	pose.squash = -0.02
	pose.eyes = 0.0
	pose.mouth = 0


static func fall(pose: Pose, time: float, side: float) -> void:
	pose.hip = Vector3(0, Pose.TALL + 0.02, 0)
	pose.lean = Vector3(0.10, 0, 0.08 * _wave(time * 1.1))
	pose.head = Vector3(0.22, 0, 0)
	for n in 2:
		var on := 1.0 - n * 2.0
		pose.hands[n] = Vector3(on * (0.42 + 0.04 * _wave(time * 2.6 + n * 0.5)), 1.22 + 0.10 * _wave(time * 2.6 + n * 0.3), 0.05)
		pose.feet[n] = Vector3(on * 0.15, 0.06 + 0.05 * _wave(time * 2.2 + n * 0.5), 0.05 * _wave(time * 2.2 + n * 0.5))
		pose.toes[n] = 0.5
	_stow(pose, side)
	pose.squash = -0.05
	pose.eyes = 1.0
	pose.mouth = 1


## An ear to the wall.
static func listen(pose: Pose, time: float, side: float) -> void:
	stand(pose, time, side)
	pose.lean = Vector3(0.28, 0, 0)
	pose.hip.z = 0.03
	pose.head = Vector3(0.10, -side * 0.9, 0.10 * side)
	var free := 1 if side > 0 else 0
	pose.hands[free] = Vector3(-side * 0.245, 1.27, 0.12)
	pose.eyes = -0.4 + 0.3 * _wave(time * 0.4)


## Look what I've got.
static func cheer(pose: Pose, time: float, side: float) -> void:
	stand(pose, time, side)
	var hop := absf(_wave(time * 1.2)) * maxf(0.0, 1.0 - time * 0.9)
	pose.hip.y += hop * 0.07
	pose.lean = Vector3(-0.12, 0, 0)
	pose.head = Vector3(-0.22, 0, 0)
	var free := 1 if side > 0 else 0
	pose.hands[free] = Vector3(-side * 0.24, 1.40 + hop * 0.05, 0.16)
	for n in 2:
		pose.feet[n].y = hop * 0.09
	pose.eyes = 0.5
	pose.mouth = 1


## Hello over the fence.
static func hail(pose: Pose, time: float, side: float) -> void:
	stand(pose, time, side)
	var free := 1 if side > 0 else 0
	pose.hands[free] = Vector3(-side * (0.36 + 0.07 * _wave(time * 1.7)), 1.36, 0.12)
	pose.head = Vector3(-0.08, 0, -side * 0.10)
	pose.eyes = 0.3
	pose.mouth = 1


static func _stow(pose: Pose, side: float) -> void:
	pose.grip = [0.0, 0.0]
	pose.spade = Transform3D(Basis(Vector3.BACK, side * 0.55), pose.hip + Vector3(side * 0.24, -0.34, -0.30))
