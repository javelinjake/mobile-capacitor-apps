class_name OiPage
extends Page
## You didn't get away.


func _ready() -> void:
	shade(0.34)
	var stack := sheet(10)
	Ui.label(stack, "Oi!", 44, Ui.WHITE, Ui.title)
	Ui.para(stack, Words.oi(main.night), 18)
	Ui.button(stack, "Try again", main.again)
	Ui.button(stack, "Back to the street", main.show_street, false)
	slide_up(stack.get_parent())


func back() -> bool:
	main.show_street()
	return true


func soil() -> float:
	return 0.40
