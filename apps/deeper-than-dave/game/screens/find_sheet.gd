class_name FindSheet
extends PanelContainer
## One thing out of the bucket: what it is, and whether to sell it or keep it.

signal sell
signal keep
signal sell_all

var it: Game.Found
var game: Game
var now := 0
var below := 0.0


func _ready() -> void:
	var look := Style.sheet(Style.DARK, 26, 20, 18)
	look.corner_radius_bottom_left = 0
	look.corner_radius_bottom_right = 0
	look.content_margin_bottom = 20 + below
	add_theme_stylebox_override("panel", look)
	var box := Style.column(4)
	add_child(box)
	var top := Style.row(8)
	box.add_child(top)
	var name_ := Style.title(Catalogue.title(it.id), 25, Style.WHITE, true)
	top.add_child(name_)
	if not game.found.has(it.id):
		top.add_child(_tag("New", Style.GREEN))
	if game.wanted(it.id, now):
		top.add_child(_tag("Wanted", Style.YELLOW))
	box.add_child(Style.words("The spade went through it. Half price." if it.broken else Catalogue.line(it.id), 18, Style.CREAM))
	box.add_child(Style.gap(10))
	var pair := Style.row(10)
	box.add_child(pair)
	var sells := Chunky.make("Sell it", Style.money(game.worth(it, now)), Style.YELLOW, 64, 20)
	var keeps := Chunky.make("Keep it", "For the shelf", Style.CARD_UP, 64, 20)
	for each: Chunky in [sells, keeps]:
		each.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pair.add_child(each)
	sells.pressed.connect(func() -> void: sell.emit())
	keeps.pressed.connect(func() -> void: keep.emit())
	if not game.can_keep(it):
		keeps.disabled = true
		keeps.say("Keep it", "It's in bits" if it.broken else "Got one already")
	if game.bucket.size() > 1:
		var total := 0
		for each in game.bucket:
			total += game.worth(each, now)
		box.add_child(Style.gap(4))
		var all := Chunky.make("Sell all %d for %s" % [game.bucket.size(), Style.money(total)], "", Style.CARD, 50, 16)
		all.pressed.connect(func() -> void: sell_all.emit())
		box.add_child(all)


static func _tag(text: String, colour: Color) -> Control:
	var made := Style.panel(colour, 10, 9, 3)
	made.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	made.add_child(Style.words(text, 14, Style.DARK, 800, false))
	return made
