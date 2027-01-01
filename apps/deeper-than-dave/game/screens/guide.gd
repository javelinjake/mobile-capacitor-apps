class_name Guide
extends RefCounted
## A word of help the first time something comes up, and not again.

var game: Game
var _moved := false
var _out := 0
var _still := 0.0


func _init(with: Game) -> void:
	game = with


func watch(delta: float, hole: Hole, screen: DigScreen) -> void:
	var digging := hole.digging
	_still = 0.0 if digging.held or digging.pushed() or hole.listening else _still + delta
	_moved = _moved or digging.pushed()
	_out = maxi(_out, hole.pieces_out)
	if _moved and _out > 2:
		game.told["stick"] = 1
	_moved = _moved or game.told.has("stick")
	if game.trips == 0 and game.bucket.is_empty() and _out < 40:
		if not _moved:
			screen.hint("Point with the stick. There's something in the wall.", 0.5)
		elif _out < 2:
			screen.hint("Hold Dig. He digs the way you point.", 0.5)
		elif not hole.things.near(digging.piece.spot if digging.piece else hole.walker.chest(), 0.5):
			screen.hint("Point him at what's sticking out of the wall.", 0.5)
	elif not _moved and game.trips > 0 and _out == 0:
		screen.hint("New: point with the stick and hold Dig. He digs where you say.", 0.5)
	elif game.room_left() == 0 and game.trips < 2:
		screen.hint("Bucket's full. Ride up and see what you've got.", 0.5)
	elif _still > 14.0 and _still < 20.0:
		screen.hint("Dave's still going.", 0.5)
