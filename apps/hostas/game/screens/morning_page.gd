class_name MorningPage
extends Page
## What's left.

var _sheet: Control


func _ready() -> void:
	shade(0.12)
	var summer := main.game.summer
	var stack := sheet(8)
	_sheet = stack.get_parent()
	Ui.label(stack, "Morning", 34, Ui.WHITE, Ui.title)
	for i in summer.leaf.size():
		var left := roundi(summer.leaf[i] * 100.0)
		Ui.row(stack, summer.plants()[i].name, "%d%% left" % left if left > 3 else "Just stalks", Ui.LIME if left >= 90 else Ui.WHITE if left >= 50 else Ui.BAD)
	Ui.para(stack, Words.tally(summer.tally, main.settings.toy_cars), 17)
	Ui.row(stack, "Cuttings sold at the gate", Words.money(summer.tally.took), Ui.LIME)
	var last := Beds.is_last(summer.night)
	Ui.button(stack, ("Open the gate" if Beds.ALL[summer.bed()].ends == &"open" else "To the show") if last else "Evening again", main.dawn)


func clear_part() -> Rect2:
	return Rect2(0, 20, size.x, maxf(180.0, (_sheet.position.y if _sheet else size.y * 0.5) - 24))


func back() -> bool:
	main.show_title()
	return true
