class_name Pops
extends Control
## Everything that jumps out of the machine and is gone again: "+2p" over the lip, coins flying up to
## the money, stars, and the big total on a big fall.

const MOST := 40
const BIG_GONE := 1.9
const SHOUTS_FOR := 2.4
const EDGE := 12.0

class Pop:
	var at: Vector2
	var text: String
	var colour: Color
	var size: int
	var age := 0.0
	## Money, for the ones that are money.
	var pence := 0.0

class Flyer:
	var from: Vector2
	var bend: Vector2
	var age := 0.0
	var tint: Color

class Star:
	var at: Vector2
	var going: Vector2
	var age := 0.0
	var size: float

## This machine's coin, small.
var coin: Texture2D
## Something funny that fell out with the last big fall.
var also := ""
## The machine is coming apart, so the big number is everything that has come out of it.
var is_breaking := false:
	set(now):
		is_breaking = now
		# A big fall that was still being counted belongs to the game before, not to the ending.
		_big_going = false
		_big_age = BIG_GONE
## Where flying coins are heading.
var target := Vector2(90, 60)
## Called as each one gets there.
var arrived: Callable

var _pops: Array[Pop] = []
var _flyers: Array[Flyer] = []
var _stars: Array[Star] = []
var _big_pence := 0.0
var _big_coins := 0
var _big_age := 99.0
var _big_going := false
var _shout := ""
var _shout_line := ""
var _shout_age := 99.0


func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func coin_won(at: Vector2, pence: float, kind: Tuning.Kind) -> void:
	var tint := Color.WHITE if kind == Tuning.Kind.TUPPENCE else Color("#DDE6F2") if kind == Tuning.Kind.TENPENCE else Style.GOLD
	if not _big_going:
		_count_up(at, pence, kind)
	if _flyers.size() < MOST:
		var flyer := Flyer.new()
		flyer.from = at
		flyer.bend = at.lerp(target, 0.4) + Vector2(randf_range(-130, 130), randf_range(-60, 60))
		flyer.tint = tint
		_flyers.append(flyer)
	for i in 1 if kind == Tuning.Kind.TUPPENCE else 5:
		_star(at, 1.0 if kind == Tuning.Kind.TUPPENCE else 1.6)


## "+2p" over the lip. Coins that land together make one bigger number rather than two on top of each other.
func _count_up(at: Vector2, pence: float, kind: Tuning.Kind) -> void:
	var wide := _half("+" + Money.say(pence), 28)
	for pop in _pops:
		if pop.pence > 0.0 and pop.age < 0.4 and absf(pop.at.x - at.x) < maxf(95.0, wide + _half(pop.text, pop.size)):
			pop.pence += pence
			pop.text = "+" + Money.say(pop.pence)
			pop.age = minf(pop.age, 0.12)
			pop.size = mini(pop.size + 2, 44)
			_swallow(pop)
			return
	if _pops.size() < MOST:
		var special := kind != Tuning.Kind.TUPPENCE
		_pop(at + Vector2(0, -8), "+" + Money.say(pence), Style.GOLD if special else Style.WHITE, 36 if special else 28)
		_pops[-1].pence = pence


func prize_won(at: Vector2, words: String) -> void:
	_pop(at + Vector2(0, -40), words, Style.GOLD, 40)
	for i in 14:
		_star(at, 2.2)


func say(at: Vector2, words: String, big := 24) -> void:
	_pop(at, words, Style.WHITE, big)


## Something worth stopping for: a name in big letters and a line under it. Either can be empty.
func shout(title: String, line: String) -> void:
	_shout = title
	_shout_line = line
	_shout_age = 0.0


func big_fall(coins: int, pence: float) -> void:
	_big_going = true
	_big_coins = coins
	_big_pence = pence
	_big_age = minf(_big_age, 0.35) if _big_age < 2.0 else 0.0


## `stays` is how long the total is left up.
func big_fall_over(coins: int, pence: float, stays := 1.54) -> void:
	_big_going = false
	_big_coins = coins
	_big_pence = pence
	_big_age = BIG_GONE - stays


## A number that has grown into the one beside it takes that one's money too.
func _swallow(pop: Pop) -> void:
	for other: Pop in _pops.duplicate():
		if other == pop or other.pence <= 0.0 or absf(other.age - pop.age) > 0.35:
			continue
		if absf(_middle(other) - _middle(pop)) < _half(other.text, other.size) + _half(pop.text, pop.size):
			pop.pence += other.pence
			pop.text = "+" + Money.say(pop.pence)
			pop.at.x = (_middle(pop) + _middle(other)) / 2.0
			_pops.erase(other)


## Where it's written from. One won by a side wall would be half off the screen.
func _middle(pop: Pop) -> float:
	var half := _half(pop.text, pop.size) + EDGE
	return clampf(pop.at.x, half, size.x - half)


## Half the width of some words, which are written from their middle.
func _half(text: String, big: int) -> float:
	return Style.bungee.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, big).x / 2.0


func _pop(at: Vector2, text: String, colour: Color, big: int) -> void:
	var pop := Pop.new()
	pop.at = at
	pop.text = text
	pop.colour = colour
	pop.size = big
	_pops.append(pop)


func _star(at: Vector2, big: float) -> void:
	if _stars.size() >= MOST * 2:
		return
	var star := Star.new()
	star.at = at
	star.going = Vector2(randf_range(-150, 150), randf_range(-330, -120)) * (0.7 + big * 0.3)
	star.size = randf_range(5, 9) * big
	_stars.append(star)


func _process(delta: float) -> void:
	for pop in _pops:
		pop.age += delta
	for flyer in _flyers:
		flyer.age += delta * 1.9
		if flyer.age >= 1.0 and arrived:
			arrived.call()
	for star in _stars:
		star.age += delta
		star.going.y += 620.0 * delta
		star.at += star.going * delta
	_pops = _pops.filter(func(pop: Pop) -> bool: return pop.age < 0.95)
	_flyers = _flyers.filter(func(flyer: Flyer) -> bool: return flyer.age < 1.0)
	_stars = _stars.filter(func(star: Star) -> bool: return star.age < 0.75)
	if not _big_going or _big_age < 0.35:
		_big_age += delta
	_shout_age += delta
	queue_redraw()


func _draw() -> void:
	for flyer in _flyers:
		var t := flyer.age * flyer.age * (3.0 - 2.0 * flyer.age)
		var at := flyer.from.lerp(flyer.bend, t).lerp(flyer.bend.lerp(target, t), t)
		var half := lerpf(17.0, 11.0, t)
		var turn := absf(cos(flyer.age * 11.0))
		draw_texture_rect(coin, Rect2(at - Vector2(half * turn, half), Vector2(half * 2.0 * turn, half * 2.0)), false, Color(flyer.tint, clampf((1.0 - t) * 5.0, 0.0, 1.0)))
	for star in _stars:
		_draw_star(star.at, star.size * (1.0 - star.age / 0.75), star.age * 5.0)
	for pop in _pops:
		var up := 1.0 - pow(1.0 - minf(pop.age / 0.95, 1.0), 2.5)
		_words(Vector2(_middle(pop), pop.at.y - 74.0 * up), pop.text, pop.size, Color(pop.colour, clampf((0.95 - pop.age) * 4.0, 0.0, 1.0)), 8)
	if _big_going or _big_age < BIG_GONE:
		_draw_big_fall()
	if _shout_age < SHOUTS_FOR:
		_draw_shout()


func _draw_big_fall() -> void:
	var arrive := clampf(_big_age / 0.22, 0.0, 1.0)
	var scale_by := 1.0 + (1.0 - arrive) * 0.5 + sin(arrive * PI) * 0.12
	var fade := 1.0 if _big_going else clampf((BIG_GONE - _big_age) * 3.0, 0.0, 1.0)
	var middle := Vector2(size.x / 2.0, size.y * 0.335)
	draw_set_transform(middle, 0.0, Vector2.ONE * scale_by)
	_words(Vector2(0, 0), "+" + Money.say(_big_pence), 78, Color(Style.GOLD, fade * arrive), 18)
	_words(Vector2(0, 46), "%d coins%s" % [_big_coins, "" if is_breaking else also if also and not _big_going else " at once"], 28, Color(Style.WHITE, fade * arrive), 11, Style.heavy)
	draw_set_transform(Vector2.ZERO)


func _draw_shout() -> void:
	var arrive := clampf(_shout_age / 0.2, 0.0, 1.0)
	var fade := arrive * clampf((SHOUTS_FOR - _shout_age) * 3.0, 0.0, 1.0)
	# As big as fits between the bulbs.
	var big := mini(54, int(54.0 * (size.x - 110.0) / maxf(Style.bungee.get_string_size(_shout, HORIZONTAL_ALIGNMENT_LEFT, -1, 54).x, 1.0)))
	draw_set_transform(Vector2(size.x / 2.0, size.y * 0.212), 0.0, Vector2.ONE * (1.0 + (1.0 - arrive) * 0.4))
	_words(Vector2.ZERO, _shout, big, Color(Style.WHITE, fade), 16)
	_words(Vector2(0, 36), _shout_line, 24, Color(Style.WHITE, fade), 10, Style.heavy)
	draw_set_transform(Vector2.ZERO)


func _words(at: Vector2, text: String, big: int, colour: Color, edge: int, font: Font = Style.bungee) -> void:
	var from := at - Vector2(font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, big).x / 2.0, 0)
	draw_string_outline(font, from + Vector2(0, 3), text, HORIZONTAL_ALIGNMENT_LEFT, -1, big, edge, Color(Style.accent_dark.darkened(0.45), colour.a))
	draw_string(font, from, text, HORIZONTAL_ALIGNMENT_LEFT, -1, big, colour)


func _draw_star(at: Vector2, big: float, turn: float) -> void:
	# A coin flung past your ear is somewhere miles off the screen, and Godot can't fill a shape out there.
	if big < 0.6 or not Rect2(Vector2.ZERO, size).grow(40.0).has_point(at):
		return
	var points := PackedVector2Array()
	for i in 8:
		points.append(at + Vector2.from_angle(turn + i * TAU / 8.0) * (big if i % 2 == 0 else big * 0.32))
	draw_colored_polygon(points, Color("#FFF0A8"))
