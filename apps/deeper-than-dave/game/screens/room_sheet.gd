class_name RoomSheet
extends PanelContainer
## He's broken into somewhere. What it is, and two things he could do about it.

signal answered(yes: bool)

var id := ""
var below := 0.0


func _ready() -> void:
	var look := Style.sheet(Style.DARK, 26, 20, 20)
	look.corner_radius_bottom_left = 0
	look.corner_radius_bottom_right = 0
	look.content_margin_bottom = 22 + below
	add_theme_stylebox_override("panel", look)
	var box := Style.column(6)
	add_child(box)
	var talk: Array = RoomTalk.ALL[id]
	box.add_child(Style.title(talk[0], 25, Style.WHITE, true))
	box.add_child(Style.words(talk[1], 18, Style.CREAM))
	box.add_child(Style.gap(8))
	var railway := id == "railway"
	var yes := Chunky.make(talk[2], "", Style.CARD_UP if railway else Style.YELLOW, 60, 17)
	var no := Chunky.make(talk[3], "", Style.YELLOW if railway else Style.CARD_UP, 60, 17)
	yes.pressed.connect(func() -> void: answered.emit(true))
	no.pressed.connect(func() -> void: answered.emit(false))
	var long := (talk[2] as String).length() + (talk[3] as String).length() > 26
	var pair: BoxContainer = Style.column(10) if long else Style.row(10)
	for each: Chunky in ([no, yes] if railway else [yes, no]):
		each.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pair.add_child(each)
	box.add_child(pair)
