class_name Guide
extends RefCounted
## A word of help the first time something comes up, and not again.

var game: Game
var _saw := false
var _still := 0.0


func _init(with: Game) -> void:
	game = with


func saw(_id: String) -> void:
	_saw = true


func watch(delta: float, hole: Hole, screen: DigScreen) -> void:
	_still = 0.0 if hole.holding or hole.view.eyes or hole.listening else _still + delta
	if hole.spadefuls + game.trips * 100 < 4:
		screen.hint("Hold your thumb on the earth.", 0.5)
	elif _saw and game.found.is_empty() and game.bucket.is_empty():
		screen.hint("Something in the wall. Hold your thumb on it.", 0.5)
	elif game.room_left() == 0 and game.trips < 2:
		screen.hint("Bucket's full. Ride up and see what you've got.", 0.5)
	elif _still > 14.0 and _still < 20.0:
		screen.hint("Dave's still going.", 0.5)
