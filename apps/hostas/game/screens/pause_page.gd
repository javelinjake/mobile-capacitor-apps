class_name PausePage
extends Page
## Everything stops while this is up.

func _ready() -> void:
	shade()
	var cars := main.settings.toy_cars
	var stack := sheet(10)
	Ui.label(stack, "Gone in for a jumper", 30, Ui.WHITE, Ui.title)
	Ui.para(stack, "Fling one 20 metres or more and it won't come back. Go past 34 and you'll hit the greenhouse." + (" The breakdown truck's a friend." if cars else " The leopard slug's a friend."))
	Ui.button(stack, "Back out", main.unpause)
	var two := HBoxContainer.new()
	two.add_theme_constant_override("separation", 8)
	stack.add_child(two)
	for one: Array in [["Who's who", main.show_who], ["Settings", main.show_settings]]:
		Ui.button(two, one[0], one[1], false).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	Ui.button(stack, "Leave it for tonight" if main.night else "Back to the front", _leave, false)


## A night half way through isn't kept, so say so.
func _leave() -> void:
	if main.night:
		main.ask("Leave it for tonight?", "It'll be this evening again when you come back, with everything where you put it.", "Leave it", main.leave_night, "Back out", main.unpause)
	else:
		main.show_title()


func back() -> bool:
	main.unpause()
	return true


func clear_part() -> Rect2:
	return main.window_before
