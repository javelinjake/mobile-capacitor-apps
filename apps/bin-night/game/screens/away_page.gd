class_name AwayPage
extends Page
## You got away. How much with, and what's next door.

var _paws: HBoxContainer


func _ready() -> void:
	shade(0.30)
	var night := main.night
	var stack := sheet(10)
	Ui.label(stack, "Over the fence", 28, Ui.WHITE, Ui.title)
	_paws = Marks.paws(stack, 0, 44, 10)
	Ui.para(stack, " ".join(Words.away(night)), 18)
	var place := main.place
	if place + 1 < Street.many():
		Ui.button(stack, "Next door", main.next_door)
		Ui.button(stack, "Do it again", main.again, false)
	else:
		Ui.para(stack, "That’s the end of the street.", 18, Ui.WHITE)
		Ui.button(stack, "Do it again", main.again)
	Ui.button(stack, "Back to the street", main.show_street, false)
	await slide_up(stack.get_parent())
	_press_them_in(night.paws())


## One at a time, like they've been walked in.
func _press_them_in(many: int) -> void:
	var going := create_tween()
	going.tween_interval(0.22)
	for i in many:
		var one: Control = _paws.get_child(i)
		going.tween_callback(func() -> void:
			one.modulate = Ui.MOON
			one.scale = Vector2.ONE * 1.5
			main.sounds.play("stamp", -6.0, 1.0 + i * 0.12)
			Buzz.bone())
		going.tween_property(one, "scale", Vector2.ONE, 0.20).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func back() -> bool:
	main.show_street()
	return true


func soil() -> float:
	return 0.46
