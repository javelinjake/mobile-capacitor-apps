class_name Visitors
extends Node3D
## Everybody who came to see the garden, standing round it with a cup of tea. And the bunting.

const COATS := 6
## The most there's room for round the edge before they'd be standing in the bed.
const MOST := 34

var _clock := 0.0


func _init(heads: int, luck: int) -> void:
	add_child(Models.piece(Models.mesh("show", "bunting"), Models.paint("solid", {"rough": 0.9, "gloss": 0.1})))
	var rng := RandomNumberGenerator.new()
	rng.seed = luck
	var many := clampi(roundi(heads * MOST / float(Judge.VILLAGE)), 2, MOST)
	var spots: Array[Vector2] = []
	var tries := 0
	while spots.size() < many and tries < 900:
		tries += 1
		var side := rng.randf()
		var out := 0.75 + absf(rng.randfn(0.0, 0.55))
		var spot := Vector2(rng.randf_range(-3.6, 3.6), Beds.LOW + 1.0 + out) if side < 0.36 else Vector2((Beds.X + 0.55 + out) * (1.0 if side < 0.68 else -1.0), rng.randf_range(-2.6, Beds.LOW + 0.8))
		if spots.all(func(other: Vector2) -> bool: return other.distance_to(spot) > 0.72):
			spots.append(spot)
	for spot in spots:
		var made := Models.piece(Models.mesh("show", "person_%d" % (rng.randi() % COATS)), Models.paint("solid", {"rough": 0.85, "gloss": 0.15}))
		made.position = Vector3(spot.x, 0.02, spot.y)
		made.scale = Vector3.ONE * rng.randf_range(0.92, 1.08)
		# Looking at one of the hostas, or at whoever's next to them.
		var at: Vector2 = Beds.ALL[1].plants[rng.randi() % 6].at if rng.randf() < 0.75 else spots[rng.randi() % spots.size()]
		made.rotation.y = atan2(at.x - spot.x, at.y - spot.y)
		made.set_meta("sway", rng.randf() * TAU)
		add_child(made)


func _process(delta: float) -> void:
	_clock += delta
	for person in get_children():
		if person.has_meta("sway"):
			var sway: float = person.get_meta("sway")
			person.rotation.z = 0.035 * sin(_clock * 1.1 + sway)
			person.rotation.x = 0.05 * maxf(0.0, sin(_clock * 0.7 + sway * 2.0))
