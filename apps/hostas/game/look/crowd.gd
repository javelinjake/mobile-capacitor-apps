class_name Crowd
extends Node3D
## Everybody who moves: the slugs, the hedgehog, the frogs and the ducks. They're drawn part way between the
## last step and the next, so they glide however fast the screen goes.

const HEDGEHOG := 1.15
const FROG := 1.35
const DUCK := 1.0

var cars := false
var ringed := false

var _crawlers: Dictionary[Slug, Crawler] = {}
var _hedgehog: MeshInstance3D
var _hedgehog_paint: ShaderMaterial
var _frogs: Dictionary[Frog, MeshInstance3D] = {}
var _ducks: Dictionary[Duck, MeshInstance3D] = {}
var _strides: Dictionary[Object, float] = {}


func clear() -> void:
	for child in get_children():
		child.queue_free()
	_crawlers.clear()
	_frogs.clear()
	_ducks.clear()
	_strides.clear()
	_hedgehog = null


func of(slug: Slug) -> Crawler:
	return _crawlers.get(slug)


## Hands over one that's been thrown, so it isn't tidied away with the ones that have gone.
func let_go(slug: Slug) -> Crawler:
	var crawler := of(slug)
	_crawlers.erase(slug)
	return crawler


func follow(night: Night, part: float, clock: float, delta: float, dark: float) -> void:
	for slug in night.slugs:
		if slug not in _crawlers:
			var made := Crawler.new(slug, cars, ringed)
			_crawlers[slug] = made
			add_child(made)
		_crawlers[slug].climb = _leaves_under.bind(night)
		_crawlers[slug].follow(part, clock, delta, dark)
	if _crawlers.size() > night.slugs.size():
		var there: Dictionary[Slug, bool] = {}
		for slug in night.slugs:
			there[slug] = true
		for slug: Slug in _crawlers.keys():
			if slug not in there:
				_crawlers[slug].queue_free()
				_crawlers.erase(slug)
	_follow_hedgehog(night.hedgehog, part, delta)
	for frog in night.frogs:
		if frog not in _frogs:
			_frogs[frog] = _walker("frog", FROG)
		_frogs[frog].rotation.y = lerp_angle(_frogs[frog].rotation.y, Crawler._angle(frog.dir), 1.0 - exp(-delta * 9.0))
		var up := sin(clampf(frog.hop, 0.0, 1.0) * PI)
		var at := frog.before.lerp(frog.at, part)
		_frogs[frog].position = Vector3(at.x, 0.03 + up * 0.75, at.y)
		_frogs[frog].scale = Vector3(1.0, 1.0 + 0.02 * sin(clock * 3.0), 1.0 + up * 0.35) * FROG
	for i in night.ducks.size():
		var duck := night.ducks[i]
		if duck not in _ducks:
			_ducks[duck] = _walker("brown_duck" if i % 2 else "duck", DUCK)
		_walk(duck, _ducks[duck], duck.before.lerp(duck.at, part), duck.dir, duck.busy, delta, 1.9)
		# They bob their necks, and tip up to eat.
		_ducks[duck].rotation.x = lerpf(_ducks[duck].rotation.x, -0.75 + 0.2 * sin(clock * 14.0) if duck.busy > 1.2 else 0.05 * sin(clock * 6.0 + i), 1.0 - exp(-delta * 9.0))


## How high the leaves are here. They go up on top to eat, where you can see them. What's been eaten won't hold
## anybody up.
func _leaves_under(at: Vector2, night: Night) -> float:
	var high := 0.0
	for i in night.summer.leaf.size():
		var size := night.summer.plant_size(i)
		var out := at.distance_to(night.summer.plant_at(i)) / size
		if out < 1.05:
			high = maxf(high, 0.47 * size * smoothstep(1.05, 0.42, out) * sqrt(night.summer.leaf[i]))
	return high


func _walker(name: String, size: float) -> MeshInstance3D:
	var made := Models.piece(Models.mesh("helpers", name), Models.paint("walker", {"dark": 1.0}))
	made.scale = Vector3.ONE * size
	add_child(made)
	return made


func _walk(who: Object, body: MeshInstance3D, at: Vector2, dir: Vector2, busy: float, delta: float, quick: float) -> void:
	var moved := Vector2(body.position.x, body.position.z).distance_to(at)
	if moved < 1.0:
		_strides[who] = _strides.get(who, 0.0) + moved * quick
	var stride: float = _strides.get(who, 0.0)
	body.position = Vector3(at.x, 0.0 if busy > 0.0 else 0.022 * absf(sin(stride * TAU)), at.y)
	body.rotation.y = lerp_angle(body.rotation.y, Crawler._angle(dir), 1.0 - exp(-delta * 9.0))
	body.rotation.z = 0.0 if busy > 0.0 else 0.05 * sin(stride * TAU)
	(body.material_override as ShaderMaterial).set_shader_parameter("stride", stride)


func _follow_hedgehog(hedgehog: Hedgehog, part: float, delta: float) -> void:
	if not hedgehog:
		if _hedgehog:
			_hedgehog.queue_free()
			_hedgehog = null
		return
	if not _hedgehog:
		_hedgehog = _walker("hedgehog", HEDGEHOG)
		_hedgehog.position = Vector3(hedgehog.at.x, 0.0, hedgehog.at.y)
		_hedgehog_paint = _hedgehog.material_override
	_walk(hedgehog, _hedgehog, hedgehog.before.lerp(hedgehog.at, part), hedgehog.dir, hedgehog.busy, delta, 2.6)
	_hedgehog_paint.set_shader_parameter("fluff", sin(hedgehog.busy * 20.0) if hedgehog.busy > 0.0 else 0.0)
