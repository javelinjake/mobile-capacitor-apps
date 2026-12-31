class_name Swings
## How each tool's swung. It's all worked out as you see it, x along the screen and z towards you, and then turned to
## suit whichever way he's facing. That way the tool's always on your side of him, and never goes through him.

## For each look: how far up the tool the near hand goes, how far up the other goes (under 0 if he only needs one), and
## how far to the side each is.
const HOLDS: Array = [
	[0.42, -1.0, 0.0], [0.40, -1.0, 0.0], [0.44, -1.0, 0.0], [0.50, -1.0, 0.0], [0.38, -1.0, 0.0],
	[0.50, 0.97, 0.0], [0.46, 0.97, 0.0], [0.34, 0.76, 0.0], [0.52, 0.98, 0.0],
	[0.74, 0.74, 0.135], [0.74, 0.74, 0.135], [0.74, 0.74, 0.135],
]
## The pick's point is this far to the side of its handle.
const PICK := Vector2(0.33, 0.085)
const IN_FRONT := 0.42


static func big(look: int) -> bool:
	return float(HOLDS[look][1]) > 0.0


static func _ease(from: float, to: float, t: float) -> float:
	return smoothstep(from, to, t)


## `turn` goes round from 0; the tool lands at Digging.HIT. `to` is the near edge of what he's digging, from his boots.
## `aim` is the way he's pointed and `yaw` the way he's facing.
static func pose(pose: Pose, look: int, swing: Tools.Swing, turn: float, to: Vector2, aim: Vector2, yaw: float, side: float, time: float) -> void:
	var hit := Digging.HIT
	# 1 wound right up, 0 stood ready, and below nought well into the ground.
	var back := _ease(0.0, hit * 0.62, turn) * (1.0 - _ease(hit * 0.70, hit, turn) ** 2.0)
	var into := _ease(hit * 0.80, hit, turn) * (1.0 - _ease(hit + 0.10, hit + 0.30, turn))
	var lift := _ease(hit + 0.06, hit + 0.30, turn) * (1.0 - _ease(0.80, 1.0, turn))
	if swing == Tools.Swing.DRILL:
		back = 0.0
		into = 0.75
		lift = 0.0
	var low := clampf((0.75 - to.y) / 0.75, 0.0, 1.0)
	var high := clampf((to.y - 1.15) / 0.6, 0.0, 1.0)
	var down := clampf(-aim.y, 0.0, 1.0)
	var level := absf(aim.x)
	_body(pose, back, into, lift, low, high, down, level, swing, side)
	var world := Transform3D()
	match swing:
		Tools.Swing.OVERHEAD:
			world = _overhead(back, into, lift, to, aim, side)
		_:
			world = _straight(look, swing, back, into, lift, to, aim, side, low, time)
	var turned := Basis(Vector3.UP, -yaw)
	pose.spade = Transform3D((turned * world.basis).orthonormalized(), turned * world.origin)
	_hands(pose, look, yaw, side, back, into)


## His weight goes back and then behind it. He gets down for what's low and up on his toes for what's high.
static func _body(pose: Pose, back: float, into: float, lift: float, low: float, high: float, down: float, level: float, swing: Tools.Swing, side: float) -> void:
	var heave := 1.0 if swing in [Tools.Swing.DIG, Tools.Swing.OVERHEAD] else 0.55
	var crouch := low * (0.17 if level > 0.5 else 0.08)
	pose.hip = Vector3(0, Pose.TALL - 0.035 - crouch - into * 0.045 * heave + back * 0.02 + high * 0.02, -0.05 * back * heave + 0.07 * into)
	pose.lean = Vector3(0.10 + low * 0.30 * level + down * 0.16 - back * 0.24 * heave + into * 0.30 * heave - high * 0.30, 0, 0)
	# The near shoulder goes back, then comes through.
	pose.lean.y = side * (into * 0.30 - back * 0.34) * heave
	pose.head = Vector3(0.02 + low * 0.22 + down * 0.24 - high * 0.42 - back * 0.05, -pose.lean.y * 0.8, 0)
	var stride := 0.10 + 0.06 * heave
	pose.feet = [Vector3(0.13, 0, stride * 0.6), Vector3(-0.13, 0, -stride * 0.6)]
	pose.toes = [high * 0.35 + into * 0.0, high * 0.35 + into * 0.25 * heave]
	pose.squash = into * 0.05 * heave - back * 0.03
	pose.eyes = -0.55 * into if heave > 0.9 else 0.15 * back
	pose.mouth = 2 if heave > 0.9 or swing == Tools.Swing.DRILL else 0


## Spoons, forks and spades: in along the way he's pointed, prised, and out.
static func _straight(look: int, swing: Tools.Swing, back: float, into: float, lift: float, to: Vector2, aim: Vector2, side: float, low: float, time: float) -> Transform3D:
	var long: float = HOLDS[look][0]
	var over: float = HOLDS[look][1]
	var grip := long if over < 0.0 else (long + over) * 0.5
	# Where his hands are happiest, and from there to what he's digging.
	var up := maxf(aim.y, 0.0)
	var home := Vector2(side * (0.10 + 0.06 * absf(aim.x)), 0.82 - low * 0.22 + up * 0.28)
	if over > 0.0:
		home = Vector2(side * lerpf(0.14, 0.02, absf(aim.x)), 0.98 - low * 0.20 + up * 0.10)
	var way := to - home
	way = aim if way.length() < 0.12 else way.normalized()
	# Not square on to him, whatever the angle: a spade going straight down leans a bit.
	if absf(way.x) < 0.22 and over > 0.0:
		way = Vector2(side * 0.22, way.y).normalized()
	way = way.slerp(aim, 0.25) if way.dot(aim) > -0.5 else way
	var pull := 0.34 if over > 0.0 else 0.26
	var short := 0.10 + back * pull - into * (0.24 if over > 0.0 else 0.19) + lift * 0.12
	var tip := to - way * short
	var turns := 0.0
	match swing:
		Tools.Swing.POKE:
			turns = lift * 0.25 - back * 0.15
		Tools.Swing.SCOOP:
			# Round and up, like getting the last of the custard.
			turns = into * 0.15 + lift * 0.95 - back * 0.60
		Tools.Swing.DIG:
			turns = into * 0.08 + lift * 0.70 - back * 0.42
		Tools.Swing.DRILL:
			tip += way * 0.018 * sin(time * 95.0) + way.orthogonal() * 0.007 * sin(time * 131.0)
	# Up is up for whichever way he's facing.
	var bent := way.rotated(turns * (1.0 if side > 0.0 else -1.0))
	if over < 0.0:
		# With just the one hand he turns it in his fist, so the hand stays about where it was.
		var fist := tip - way * grip
		tip = fist + bent * grip
	else:
		tip += Vector2(-side * 0.05, 0.20) * lift
	# Don't let it slide so far back that he can't reach it.
	var hold := tip - bent * grip
	var far := hold - home
	var reach := 0.42 if over > 0.0 else 0.36
	if far.length() > reach:
		tip -= far - far.limit_length(reach)
	var shaft := Vector3(-bent.x, -bent.y, 0.10).normalized()
	var face := (Vector3.BACK * 0.80 + Vector3.UP * 0.75 * absf(bent.x) + Vector3.LEFT * side * 0.35 * absf(bent.y)).normalized()
	face = (face - shaft * face.dot(shaft)).normalized()
	return Transform3D(Basis(shaft.cross(face), shaft, face), Vector3(tip.x, tip.y, IN_FRONT - 0.08))


## The pick goes up behind him and comes over the top.
static func _overhead(back: float, into: float, lift: float, to: Vector2, aim: Vector2, side: float) -> Transform3D:
	# How the handle lies when the point's in: hands below it for along, above it for down.
	var tilt := lerpf(-0.72, 0.80, -aim.y) if aim.y < 0.0 else lerpf(-0.72, -0.40, aim.y)
	var handle := Vector2(-side * cos(tilt), sin(tilt))
	var angle := handle.angle() - PI * 0.5
	var point := Vector2(-side * PICK.x, PICK.y)
	# Whichever end of the head is nearer the way he's pointed.
	if point.rotated(angle).dot(aim) < Vector2(-point.x, point.y).rotated(angle).dot(aim):
		point.x = -point.x
	# Under a roof, it comes round from below.
	var over := -0.55 if aim.y > 0.5 else 1.0
	var head := to + aim * (0.10 * into - 0.05 * (1.0 - into)) - point.rotated(angle)
	var fist := head + handle * 0.60
	# His hands stay in reach, and rise with it.
	var home := Vector2(side * 0.02, 0.86)
	fist = home + (fist - home).limit_length(0.26)
	fist += Vector2(-side * 0.04, 0.34 * over) * back + Vector2(0, 0.10) * lift
	var swung := side * (1.75 * back + 0.35 * lift - 0.06 * into) * over
	var lies := handle.rotated(swung)
	head = fist - lies * 0.60
	var up := Vector3(lies.x, lies.y, 0.06).normalized()
	var across := up.cross(Vector3.BACK).normalized()
	return Transform3D(Basis(across, up, across.cross(up)), Vector3(head.x, head.y, IN_FRONT))


static func _hands(pose: Pose, look: int, yaw: float, side: float, back: float, into: float) -> void:
	var near := 1 if side > 0.0 else 0
	var holds: Array = HOLDS[look]
	var wide: float = holds[2]
	pose.holds[near] = holds[0]
	pose.grip[near] = 1.0
	pose.spans = [0.0, 0.0]
	if float(holds[1]) > 0.0:
		pose.holds[1 - near] = holds[1]
		pose.grip[1 - near] = 1.0
		if wide > 0.0:
			# One on each side, whichever way round that is from here.
			var turned := (Basis(Vector3.UP, yaw) * pose.spade.basis.x).x
			pose.spans[near] = -wide * signf(turned) * side
			pose.spans[1 - near] = wide * signf(turned) * side
		return
	# The other arm's out for balance.
	pose.grip[1 - near] = 0.0
	pose.hands[1 - near] = Vector3((1.0 if near == 1 else -1.0) * (0.36 + into * 0.03), 0.62 + back * 0.06 + into * 0.04, -0.02 + into * 0.05)


## What he does with it when he's not digging. `how` is stand, walk or stow.
static func carry(pose: Pose, look: int, how: String, side: float, bounce := 0.0) -> void:
	var holds: Array = HOLDS[look]
	var on := 0 if side > 0.0 else 1
	pose.spans = [0.0, 0.0]
	if how == "stow":
		pose.grip = [0.0, 0.0]
		var drop := 0.34 if big(look) else 0.02
		pose.spade = Transform3D(Basis(Vector3.BACK, side * 0.55), pose.hip + Vector3(side * 0.24 * (1.0 if big(look) else 0.5), -drop, -0.30))
		return
	pose.grip = [1.0 if on == 0 else 0.0, 1.0 if on == 1 else 0.0]
	if not big(look):
		# Held up in his fist, like it's a proper tool.
		pose.holds = [holds[0], holds[0]]
		var fist := Vector3(side * 0.37, 0.72 + bounce * 0.03, 0.20)
		var turn := Basis(Vector3.BACK, PI - side * 0.30) * Basis(Vector3.RIGHT, 0.25)
		pose.spade = Transform3D(turn, fist - turn.y * float(holds[0]))
		return
	var top := 0.975 if float(holds[2]) <= 0.0 else float(holds[1])
	if look == 7:
		top = 0.80
	pose.holds = [top, top]
	if float(holds[2]) > 0.0:
		pose.spans = [holds[2], -float(holds[2])]
	if how == "stand":
		pose.spade = Transform3D(Basis(Vector3.RIGHT, 0.12) * Basis(Vector3.BACK, -side * 0.10), Vector3(side * 0.36, 0.0, 0.22))
	else:
		pose.holds = [0.86 * top, 0.86 * top]
		pose.spade = Transform3D(Basis(Vector3.RIGHT, 2.35) * Basis(Vector3.BACK, 0.12 * side), Vector3(side * 0.22, 1.42 - (0.975 - top) * 0.6 + bounce * 0.03, -0.48 + (0.975 - top) * 0.5))
