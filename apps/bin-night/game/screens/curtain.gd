class_name Curtain
extends ColorRect
## What's up while the game gets ready, and for a moment between one garden and the next.

const TAKES := 0.55

var _name: TextureRect


func _ready() -> void:
	color = Ui.MIDNIGHT
	Ui.pin(self, 0, 0, 0, 0)
	_name = Ui.picture(self, "logo", Vector2.ZERO)
	Ui.pin(_name, 0, 0, 0, 0)


## The name goes up to where it lives, and the garden comes in behind it.
func up(front: TitlePage) -> void:
	front.logo.modulate.a = 0.0
	await get_tree().process_frame
	var home := front.logo.get_global_rect()
	var going := create_tween().set_parallel().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	going.tween_property(self, "color:a", 0.0, TAKES)
	going.tween_property(_name, "position", home.position, TAKES)
	going.tween_property(_name, "size", home.size, TAKES)
	await going.finished
	if is_instance_valid(front):
		front.logo.modulate.a = 1.0
	_name.visible = false
	visible = false


## Goes dark, does something slow, and comes back.
func between(what: Callable) -> void:
	visible = true
	color = Color(Ui.MIDNIGHT, 0.0)
	var down := create_tween()
	down.tween_property(self, "color:a", 1.0, 0.16)
	await down.finished
	what.call()
	# A couple of pictures with everything in it, so the stutter's had in the dark.
	for i in 3:
		await get_tree().process_frame
	var away := create_tween()
	away.tween_property(self, "color:a", 0.0, 0.28)
	await away.finished
	visible = false
