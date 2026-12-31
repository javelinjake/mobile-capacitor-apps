class_name ShowPage
extends Page
## The judge has been round.

var _rank: int
var _better: bool
var _rosette: Control


func _init(rank: int, better: bool) -> void:
	super()
	_rank = rank
	_better = better


func _ready() -> void:
	var summer := main.game.summer
	var bed := summer.bed()
	var ends: StringName = Beds.ALL[bed].ends
	var left := Judge.whole_bed(summer) if ends == &"open" else Judge.leaves(Judge.best_three(summer))
	var heads := Judge.heads(left)
	var stack := sheet(10)
	if ends != &"open" and _rank >= Judge.Rank.THIRD:
		_pin_on(stack)
	var said: String = "£%d" % heads if ends == &"open" else Words.RANKS[_rank]
	var big := Ui.para(stack, said, 46 if said.length() < 9 else 33, Ui.LIME, Ui.title)
	big.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER if ends != &"open" and _rank >= Judge.Rank.THIRD else HORIZONTAL_ALIGNMENT_LEFT
	Ui.para(stack, Words.show(ends, roundi(left * 100.0), heads), 19, Ui.WHITE)
	Ui.para(stack, Words.remark(ends, _rank))
	if ends == &"big":
		Ui.para(stack, Words.neighbour(Judge.whole_bed(summer), main.settings.toy_cars))
	if _better:
		Ui.para(stack, "Your best yet.", 17, Ui.LIME)
	Ui.button(stack, ["Then what?", "On to August", "Same again next year"][bed], main.after_show)


func _pin_on(stack: Node) -> void:
	var middle := CenterContainer.new()
	middle.custom_minimum_size.y = 124
	stack.add_child(middle)
	var rosette := TextureRect.new()
	rosette.texture = Marks.rosette(_rank)
	middle.add_child(rosette)
	var place := Ui.label(rosette, ["", "", "3rd", "2nd", "1st"][_rank], 27, [Color.BLACK, Color.BLACK, Color("94611c"), Color("285288"), Color("9c231f")][_rank], Ui.title, HORIZONTAL_ALIGNMENT_CENTER)
	place.size = Vector2(120, 108)
	place.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	rosette.pivot_offset = Vector2(60, 54)
	rosette.scale = Vector2.ZERO
	_rosette = rosette
	var pop := create_tween()
	pop.tween_interval(0.45)
	pop.tween_property(rosette, "scale", Vector2.ONE, 0.5).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func back() -> bool:
	main.show_title()
	return true


func clear_part() -> Rect2:
	return Rect2(0, 30, size.x, size.y * 0.42)
