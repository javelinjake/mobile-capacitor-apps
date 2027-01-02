class_name Watch
## Everybody who might notice: the lights, who comes to the window, the dogs, people outside, and the pigeons.

## How long a light stays on after the last thing it saw.
const LIT_FOR := 4.5
## How long it takes them to get to the window, and if they're up already.
const TO_WINDOW := 1.25
const TO_WINDOW_AWAKE := 0.5
## How long they stop there once there's nothing to see.
const STAYS := 3.2
## Out in the light for this long and that's it.
const SPOTTED := 0.85
## How quickly a light feels you: trotting, sneaking, and sneaking under a better one.
const QUICK := 3.4
const SLOW := 0.16
const SHARP := 0.25
## Somebody outside's a lot closer.
const SPOTTED_NEAR := 0.45
const DOG_UP := 6.5
const DOG_RUNS := 4.5
const DOG_AMBLES := 1.4
## How long a brick rocks on the edge before it goes.
const ROCKS := 1.8
const PEERS := 3.5
const STIRS := 4.5
const CHAIR_SEES := 4.5
## How long she takes to open her eyes.
const EYES := 0.5


static func step(n: Night) -> void:
	_bricks(n)
	var caught_sight := _lights(n)
	if _guests(n) or _chair(n) or _peering(n):
		caught_sight = true
	if caught_sight:
		n.seen += Night.STEP / ((SPOTTED_NEAR if n.seen_by == Night.By.GUEST else SPOTTED) * n.patience)
	elif not any_lit(n):
		n.seen = maxf(0.0, n.seen - Night.STEP * 0.6)
	if n.seen >= 1.0:
		n.over = Night.Over.SEEN
	_dogs(n)
	if not n.pigeons_gone and not is_nan(n.garden.roost) and n.noise > Loud.WAKE:
		n.pigeons_gone = true
		n.woken = true
		n.heard.append([&"pigeons", 1.0])


static func any_lit(n: Night) -> bool:
	for left in n.lit:
		if left > 0.0:
			return true
	return false


## True if somebody at a window can see him.
static func _lights(n: Night) -> bool:
	var g := n.garden
	var dt := Night.STEP
	var bright := false
	var in_sight := false
	var quick := absf(n.vx) + absf(n.vy) * 0.5
	for i in g.lamps.size():
		var lamp := g.lamps[i]
		var under := not n.hidden and lamp.sees(n.x, n.y, n.time)
		if lamp.hears:
			n.feel[i] = 1.0 if n.noise > Loud.WAKE else n.noise / Loud.WAKE
		elif under and quick > 2.0:
			n.feel[i] += dt * QUICK / n.patience
		elif under and quick > 0.3:
			n.feel[i] += dt * (SHARP if g.sharp else SLOW) / n.patience
		else:
			n.feel[i] = maxf(0.0, n.feel[i] - dt * 0.8)
		if n.feel[i] >= 1.0:
			n.feel[i] = 1.0
			if n.lit[i] <= 0.0:
				n.lights_set_off += 1
				n.heard.append([&"click", 1.0])
			n.lit[i] = LIT_FOR
		n.lit[i] = maxf(0.0, n.lit[i] - dt)
		if n.lit[i] > 0.0:
			bright = true
			if n.watching > 0.0 and under:
				in_sight = true
				n.seen_by = Night.By.WINDOW
	if g.sat_up:
		n.watching = STAYS
	elif n.watching > 0.0:
		n.watching = STAYS if bright else n.watching - dt
	elif bright or n.noise > Loud.UP or _any_dog(n):
		n.coming += dt / n.patience
		if n.coming > (TO_WINDOW_AWAKE if g.awake else TO_WINDOW):
			n.watching = STAYS
			n.coming = 0.0
	else:
		n.coming = 0.0
	return in_sight


static func _any_dog(n: Night) -> bool:
	for left in n.dog_awake:
		if left > 0.0:
			return true
	return false


static func _dogs(n: Night) -> void:
	var g := n.garden
	for i in g.dogs.size():
		if n.noise > Loud.WAKE:
			if n.dog_awake[i] <= 0.0:
				n.heard.append([&"bark", 1.0])
				n.woken = true
			n.dog_awake[i] = DOG_UP
		if n.dog_awake[i] <= 0.0:
			n.dog_x[i] = move_toward(n.dog_x[i], g.dogs[i].x, Night.STEP * DOG_AMBLES)
			continue
		n.dog_awake[i] -= Night.STEP
		n.dog_x[i] = move_toward(n.dog_x[i], clampf(n.x, g.dogs[i].y, g.dogs[i].z), Night.STEP * DOG_RUNS)
		if absf(n.dog_x[i] - n.x) < 0.62 and n.y < 0.75 and n.over == Night.Over.NOT_YET:
			n.over = Night.Over.CAUGHT
			n.seen_by = Night.By.DOG


static func _guests(n: Night) -> bool:
	if n.hidden or n.y > 1.5:
		return false
	for guest in n.garden.guests:
		var away := (n.x - guest.at(n.time)) * guest.facing(n.time)
		if away > -0.3 and away < Garden.Guest.SEES:
			n.seen_by = Night.By.GUEST
			return true
	return false


static func _chair(n: Night) -> bool:
	if is_nan(n.garden.chair):
		return false
	if n.noise > Loud.STIR:
		if n.stirred <= 0.0:
			n.woken = true
			n.stirred = STIRS + EYES
			n.heard.append([&"stir", 1.0])
		n.stirred = maxf(n.stirred, STIRS)
	n.stirred = maxf(0.0, n.stirred - Night.STEP)
	if n.stirred <= 0.0 or n.stirred > STIRS or n.hidden or n.y > 2.0 or absf(n.x - n.garden.chair) > CHAIR_SEES:
		return false
	n.seen_by = Night.By.CHAIR
	return true


static func _bricks(n: Night) -> void:
	for i in n.rocking.size():
		if n.rocking[i] <= 0.0:
			continue
		n.rocking[i] -= Night.STEP
		if n.rocking[i] <= 0.0:
			n.rocking[i] = -1.0
			n.peering = PEERS
			n.peering_at = n.garden.peers[i]
			n.bang(&"brick", Loud.BRICK)


## He's heard the brick, and he's shining a torch at the bins. If you're not there, it was the wind.
static func _peering(n: Night) -> bool:
	n.peering = maxf(0.0, n.peering - Night.STEP)
	if n.peering <= 0.0 or n.hidden or n.y > 2.6 or n.x < n.peering_at.x or n.x > n.peering_at.y:
		return false
	n.seen_by = Night.By.BRICK
	return true
