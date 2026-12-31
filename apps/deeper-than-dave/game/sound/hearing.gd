class_name Hearing
extends RefCounted
## His ear to the wall. The nearer Dave is, the louder he hums.

const TAP_EVERY := 0.7

var sounds: Sounds
var _next := 0.0


func _init(noise: Sounds) -> void:
	sounds = noise


## Returns what he makes of it.
func listen(delta: float, game: Game, him: Vector2) -> String:
	var near := DaveTalk.whereabouts(game, him)
	var loud := clampf(1.0 - near.far / 14.0, 0.05, 1.0)
	sounds.want("humming", linear_to_db(loud) - 4.0)
	_next -= delta
	if _next <= 0.0:
		_next = TAP_EVERY
		sounds.play("spade_far", linear_to_db(loud) - 6.0)
	return near.says
