class_name Moves
## How he gets about: trotting, sneaking, jumping, grabbing hold of things and dropping off them.

const TROT := 4.1
const SNEAK := 1.55
const FALL := 23.0
const LEAP := 8.75
## How far above his feet he can get hold of something in the air.
const REACH := 0.78
const HALF := 0.36
## Anything lower than this he walks up.
const KERB := 0.28
const CLIMBS_IN := 0.26
const TOO_EARLY := 0.13
const TOO_LATE := 0.09
## Hop for me: how high a step, and how wide a gap.
const HOP_UP := 1.2
const HOP_OVER := 1.5


static func step(n: Night, go: float, sneak: bool, jump: bool) -> void:
	var dt := Night.STEP
	n.sneaking = sneak and n.on != &""
	if absf(go) > 0.1:
		n.facing = 1 if go > 0.0 else -1
	if n.climb >= 0.0:
		_climbing(n, jump)
		return
	if n.hops and not jump and not sneak and n.on != &"" and absf(go) > 0.1:
		jump = _should_hop(n, signf(go))
	n.vx = move_toward(n.vx, (SNEAK if n.sneaking else TROT) * go, dt * (34.0 if n.on != &"" else 20.0))
	n.early = TOO_EARLY if jump and not n.held else maxf(0.0, n.early - dt)
	n.late = TOO_LATE if n.on != &"" else maxf(0.0, n.late - dt)
	n.drop = maxf(0.0, n.drop - dt)
	if n.early > 0.0 and n.late > 0.0:
		_leap(n)
	if n.held and not jump and n.vy > 3.0:
		n.vy *= 0.5
	n.held = jump or n.hops and n.vy > 0.0 and n.held
	if _along(n, go):
		return
	_up_and_down(n, jump)
	if n.on != &"" and absf(n.vx) > 0.4:
		n.pace += absf(n.vx) * dt
		if n.pace > (0.6 if n.sneaking else 0.95):
			n.pace = 0.0
			# You can't tiptoe through a pond.
			n.bang(StringName(n.on + " step"), Loud.STEP[n.on] * (0.1 if n.sneaking and n.on != &"water" else 1.0))


static func _climbing(n: Night, jump: bool) -> void:
	n.climb += Night.STEP / CLIMBS_IN
	var k := clampf(n.climb, 0.0, 1.0)
	# Up first, then over.
	n.x = lerpf(n.climb_from.x, n.climb_to.x, maxf(0.0, k * 2.0 - 1.0))
	n.y = lerpf(n.climb_from.y, n.climb_to.y, minf(1.0, k * 1.6))
	if n.climb >= 1.0:
		n.climb = -1.0
		n.x = n.climb_to.x
		n.y = n.climb_to.y
		n.on = n.climb_on
		n.back = n.climb_back
		n.vy = 0.0
		n.bang(n.on, Loud.LAND[n.on] * 0.22)
	n.held = jump


static func _leap(n: Night) -> void:
	if n.sneaking and _on_ledge(n):
		n.drop = 0.22
	else:
		n.vy = LEAP
		n.back = 0.0
		n.heard.append([&"leap", 1.0])
	n.on = &""
	n.early = 0.0
	n.late = 0.0


## Goes left or right as far as it can. True if he got hold of something.
static func _along(n: Night, go: float) -> bool:
	var g := n.garden
	var to := clampf(n.x + n.vx * Night.STEP, 0.2, g.wide)
	for i in g.solid_high.size():
		var high := g.solid_high[i]
		var from := g.solid_from[i]
		var end := g.solid_to[i]
		if n.y >= high - 0.02 or to + HALF <= from or to - HALF >= end:
			continue
		if high - n.y <= KERB and n.on != &"":
			n.y = high
			continue
		var left := n.x < (from + end) * 0.5
		var pushing := go > 0.1 if left else go < -0.1
		if pushing and high - n.y < REACH and n.on == &"" and n.vy < 6.0:
			_pull_up(n, Vector2(from + HALF * 0.9 if left else end - HALF * 0.9, high), g.solid_is[i], 0.0)
			return true
		to = minf(to, from - HALF) if left else maxf(to, end + HALF)
		n.vx = 0.0
	n.x = to
	return false


static func _up_and_down(n: Night, jump: bool) -> void:
	var g := n.garden
	if n.on == &"":
		n.vy -= FALL * Night.STEP
	var to := n.y + n.vy * Night.STEP
	var was := n.on
	n.on = &""
	if n.vy <= 0.0:
		var what := g.ground_at(n.x)
		var best := -0.12 if what == &"water" else 0.0
		var far := 0.0
		for i in g.solid_high.size():
			if g.solid_high[i] > best and n.y >= g.solid_high[i] - 0.06 and n.x + HALF * 0.7 > g.solid_from[i] and n.x - HALF * 0.7 < g.solid_to[i]:
				best = g.solid_high[i]
				what = g.solid_is[i]
		if n.drop <= 0.0:
			for i in g.ledge_high.size():
				if g.ledge_high[i] > best and n.y >= g.ledge_high[i] - 0.06 and n.x + HALF * 0.5 > g.ledge_from[i] and n.x - HALF * 0.5 < g.ledge_to[i]:
					best = g.ledge_high[i]
					what = g.ledge_is[i]
					far = g.ledge_back[i]
		if to <= best:
			to = best
			n.on = what
			n.back = far
			if was == &"":
				_land(n, what, -n.vy)
			if n.on != &"":
				n.vy = 0.0
	# Near the top of a jump, with the button still down, he grabs anything he can reach.
	if n.on == &"" and jump and n.vy < 3.2 and n.vy > -3.5 and n.drop <= 0.0 and was == &"":
		for i in g.ledge_high.size():
			var above := g.ledge_high[i] - n.y
			if above > 0.1 and above < REACH and n.x + HALF * 0.4 > g.ledge_from[i] and n.x - HALF * 0.4 < g.ledge_to[i] and g.ledge_is[i] != &"trampoline":
				_pull_up(n, Vector2(n.x, g.ledge_high[i]), g.ledge_is[i], g.ledge_back[i])
				return
	n.y = to


static func _on_ledge(n: Night) -> bool:
	var g := n.garden
	for i in g.ledge_high.size():
		if g.ledge_is[i] == n.on and absf(n.y - g.ledge_high[i]) < 0.03:
			return true
	return false


static func _pull_up(n: Night, to: Vector2, what: StringName, far: float) -> void:
	n.climb = 0.0
	n.climb_from = Vector2(n.x, n.y)
	n.climb_to = to
	n.climb_on = what
	n.climb_back = far
	n.vx = 0.0
	n.vy = 0.0
	n.on = &""


static func _land(n: Night, what: StringName, speed: float) -> void:
	if what == &"trampoline" and speed > 2.5:
		n.vy = minf(speed * 0.98 + 2.2, 11.4)
		n.on = &""
		n.bang(what, 12.0)
		return
	n.bang(what, Loud.LAND[what] * clampf(speed / 7.0, 0.15, 1.3))
	if what == &"bin" and speed > 3.0:
		n.landed_on_bin()


## For people who'd rather not press jump: whether there's a step in front, or a gap, that he can manage.
static func _should_hop(n: Night, way: float) -> bool:
	var g := n.garden
	if n.held:
		return false
	var nose := n.x + way * (HALF + 0.3)
	for i in g.solid_high.size():
		var up := g.solid_high[i] - n.y
		if up > KERB and up < HOP_UP and nose > g.solid_from[i] and nose < g.solid_to[i]:
			return true
	var toe := n.x + way * 0.2
	if _height_at(g, toe, n.y) >= n.y - 0.3 and not (n.y < 0.1 and g.ground_at(n.x + way * 0.7) == &"water"):
		return false
	var gap := 0.5
	while gap < HOP_OVER + 1.2:
		var there := _height_at(g, n.x + way * gap, n.y + 0.4)
		if there > n.y - 0.5 and not (there < 0.1 and g.ground_at(n.x + way * gap) == &"water"):
			return true
		gap += 0.3
	return false


## The top of whatever's under here, starting from this high.
static func _height_at(g: Garden, x: float, below: float) -> float:
	var best := -0.12 if g.ground_at(x) == &"water" else 0.0
	for i in g.solid_high.size():
		if g.solid_high[i] <= below + 0.06 and x > g.solid_from[i] and x < g.solid_to[i]:
			best = maxf(best, g.solid_high[i])
	for i in g.ledge_high.size():
		if g.ledge_high[i] <= below + 0.06 and x > g.ledge_from[i] and x < g.ledge_to[i]:
			best = maxf(best, g.ledge_high[i])
	return best
