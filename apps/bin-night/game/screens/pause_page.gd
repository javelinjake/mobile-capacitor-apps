class_name PausePage
extends Page
## Everything stops while this is up.


func _ready() -> void:
	shade(0.45)
	var stack := sheet(10)
	Ui.label(stack, "Keeping still", 28, Ui.WHITE, Ui.title)
	Ui.para(stack, "Three bones is one paw print. All five is two. All five, and no light and no dog, is three.", 18)
	Ui.button(stack, "Carry on", main.carry_on)
	var two := HBoxContainer.new()
	two.add_theme_constant_override("separation", 8)
	stack.add_child(two)
	for one: Array in [["Start again", main.again], ["Settings", main.show_settings]]:
		Ui.button(two, one[0], one[1], false).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	Ui.button(stack, "Back to the street", main.show_street, false)
	slide_up(stack.get_parent())


func back() -> bool:
	main.carry_on()
	return true


func soil() -> float:
	return 0.45
