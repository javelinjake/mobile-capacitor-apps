class_name MovePage
extends Page
## Drag the buttons to wherever your thumbs are.

var pads: Pads


func _ready() -> void:
	shade(0.25)
	pads = Pads.new(main.settings)
	pads.moving = true
	add_child(pads)
	var stack := Ui.panel(self, Ui.MIDNIGHT, 26, 18)
	stack.add_theme_constant_override("separation", 10)
	Ui.pin(stack.get_parent(), 12, 12, 12, NAN)
	var spare := maxf(0.0, (main.room_size().x - Ui.WIDEST) * 0.5)
	stack.get_parent().offset_left += spare
	stack.get_parent().offset_right -= spare
	Ui.label(stack, "Move the buttons", 24, Ui.WHITE, Ui.title)
	Ui.para(stack, "Drag them to wherever your thumbs are.", 18)
	Ui.button(stack, "That’ll do", _done)
	Ui.button(stack, "Put them back", func() -> void:
		main.settings.spots.clear()
		pads.lay_out(), false)


func _done() -> void:
	main.settings_changed()
	main.close_page()


func back() -> bool:
	_done()
	return true
