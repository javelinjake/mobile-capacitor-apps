class_name ShowPage
extends Page
## The judge has been round.

var _rank: int
var _better: bool
var _sheet: Control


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
	_sheet = stack.get_parent()
	var said: String = "£%d" % heads if ends == &"open" else Words.RANKS[_rank]
	Ui.para(stack, said, 46 if said.length() < 9 else 33, Ui.LIME, Ui.title)
	Ui.para(stack, Words.show(ends, roundi(left * 100.0), heads), 19, Ui.WHITE)
	Ui.para(stack, Words.remark(ends, _rank))
	if ends == &"big":
		Ui.para(stack, Words.neighbour(Judge.whole_bed(summer), main.settings.toy_cars))
	if _better:
		Ui.para(stack, "Your best yet.", 17, Ui.LIME)
	Ui.button(stack, ["Then what?", "On to August", "Same again next year"][bed], main.after_show)


func back() -> bool:
	main.show_title()
	return true


func clear_part() -> Rect2:
	var under := _sheet.position.y if _sheet else size.y * 0.5
	if main.stage.has_visitors():
		# Room round the edge for everybody.
		return Rect2(size.x * 0.13, 66.0, size.x * 0.74, under - 66.0 - 74.0)
	return Rect2(0.0, 8.0, size.x, under - 16.0)
