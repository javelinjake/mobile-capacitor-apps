class_name Digging
extends RefCounted
## The Dig button and the stick, turned into swings. He digs the way he's pointed and stops when you let go. Each swing
## does a set amount of work, and when a piece has had enough it comes out whole.

signal hit(piece: Pieces.Piece, gone: bool)

## How far through a swing the tool lands.
const HIT := 0.42
## Where a swing starts when he's been stood waiting, so the first one lands sooner.
const READY := 0.10
## Nearly straight along or down is meant to be straight along or down.
const SNAP := 0.21
## Point more than this far from the piece he's on and he leaves it.
const TURNED := 0.27
const LOOK_EVERY := 0.09
const QUICKEST := 0.55

var ground: Ground
var walker: Walker
var game: Game
var pieces := Pieces.new()

## The stick, as long as 1, and whether Dig's held.
var stick := Vector2.ZERO
var held := false
## Which way he's pointed. It stays where it was left.
var aim := Vector2.DOWN
var piece: Pieces.Piece
## How far round a swing he is, from 0 to 1.
var turn := 0.0
var swinging := false
var swings := 0

## One he'd started on and left. If he comes back to it, what he'd done still counts.
var _begun: Pieces.Piece
var _aimed := Vector2.DOWN
var _quick := 1.0
var _look := 0.0
var _looked := [Vector2.INF, Vector2.ZERO, -1]


func forget() -> void:
	piece = null
	_begun = null
	held = false
	stick = Vector2.ZERO
	swinging = false
	turn = 0.0
	_looked = [Vector2.INF, Vector2.ZERO, -1]


static func straightened(way: Vector2) -> Vector2:
	var angle := way.angle()
	var square := roundf(angle / (PI * 0.5)) * PI * 0.5
	return Vector2.from_angle(square if absf(angle_difference(angle, square)) < SNAP else angle)


func pushed() -> bool:
	return stick.length() > 0.3


func update(delta: float) -> void:
	if pushed():
		aim = straightened(stick)
	_look -= delta
	if piece and piece.done > 0.0:
		_begun = piece
	if walker.how == Walker.How.FALL and walker.speed.y < -2.5:
		piece = null
	elif piece and (absf(aim.angle_to(_aimed)) > TURNED or not pieces.still(piece, walker.at, aim)):
		piece = null
	if not piece:
		_find()
	_swing(delta)


func _find() -> void:
	# Nothing's changed since the last time there was nothing there.
	var caught := held and walker.blocked
	if _look > 0.0 or (not caught and walker.at.distance_to(_looked[0]) < 0.03 and aim == _looked[1] and ground.changes == _looked[2]):
		return
	_look = 0.0 if held else LOOK_EVERY
	_looked = [walker.at, aim, ground.changes]
	piece = pieces.next(walker.at, aim, Tools.size(game.levels.tool), walker.side)
	if not piece and caught:
		piece = pieces.lump(walker.at, aim, Tools.size(game.levels.tool), walker.bump)
	_aimed = aim
	if piece:
		var deep := -piece.spot.y
		piece.needs = Config.needs(piece.earth, deep, Layers.kind_at(piece.spot.x, deep))
		if _begun and _begun.spot.distance_to(piece.spot) < piece.size * 0.6:
			piece.done = minf(_begun.done, piece.needs * 0.95)


func _swing(delta: float) -> void:
	if not swinging:
		if not held or not piece:
			return
		swinging = true
		turn = READY
		_hurry()
	var left := delta / (Tools.period(game.levels.tool) * _quick)
	while left > 0.0:
		var to := HIT if turn < HIT else 1.0
		var step := minf(left, to - turn)
		turn += step
		left -= step
		if turn < to - 0.00001:
			return
		if to == HIT:
			turn = HIT + 0.00002
			_land()
		elif held and piece:
			turn = 0.0
			_hurry()
		else:
			swinging = false
			turn = 0.0
			return


## A piece that only needs half a swing more gets one in half the time, so a slightly better tool's always slightly
## quicker, and ground that's easy for it means quicker swings and not bigger bites.
func _hurry() -> void:
	_quick = clampf((piece.needs - piece.done) / Config.power(game.levels.tool), QUICKEST, 1.0)


func _land() -> void:
	swings += 1
	if not piece:
		return
	piece.done += Config.power(game.levels.tool)
	if piece.done < piece.needs:
		hit.emit(piece, false)
		return
	var gone := piece
	piece = null
	_begun = null
	ground.bite(gone.spot, gone.size)
	hit.emit(gone, true)
	_look = 0.0
	_find()


## Which way his feet should go. While he digs, he only shuffles up to what he's digging.
func lead() -> Vector2:
	if not held:
		return stick
	if piece and not piece.lump:
		if aim.y < -0.9:
			return Vector2(clampf((pieces.column - walker.at.x) * 6.0, -0.5, 0.5), 0.0)
		return aim * 0.6 if pieces.gap(piece, walker.at, aim) > 0.10 else Vector2.ZERO
	if piece:
		return Vector2.ZERO
	if pushed():
		return stick
	# Dig's held and the stick isn't: he carries on the way he was going, if there's anything there to dig.
	if walker.how == Walker.How.CLIMB and aim.y < -0.55:
		return aim
	return aim * 0.7 if _earth_ahead() else Vector2.ZERO


func _earth_ahead() -> bool:
	for far: float in [0.8, 1.1, 1.4, 1.7]:
		for high: float in [0.25, 0.85, 1.45]:
			if ground.at(walker.at + Vector2(0, high) + aim * far) > 0.0:
				return true
	return false
