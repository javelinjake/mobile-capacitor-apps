class_name GardenScreen
extends Screen
## Up top: how you're doing, what Dave's got to say, what came up in the bucket, and the way back down.

signal down
signal shed
signal shelf
signal settings
signal sold(much: int)
signal kept(id: String)
signal showing(id: String)

var game: Game
var now := 0
var bubble := Bubble.new()

var _card := DepthCard.new()
var _money := Style.title("£0", 22, Style.DARK)
var _purse := Style.panel(Style.YELLOW, 16, 13, 5)
var _cog := Chunky.round("cog")
var _buttons := Style.column(10)
var _down := Chunky.make("Down you go", "", Style.YELLOW, 72, 25)
var _shed := Chunky.make("Shed", "£0 to spend", Style.DARK, 60, 18)
var _shelf := Chunky.make("Shelf", "", Style.DARK, 60, 18)
var _sheet: FindSheet
var _count := 0.0


func _ready() -> void:
	pin(_card, Style.EDGE, 20 + inset.x)
	pin(_cog, Style.EDGE, 20 + inset.x, 52, false, true)
	_purse.add_child(_money)
	pin(_purse, Style.EDGE + 62, 26 + inset.x, 0, false, true)
	add_child(bubble)
	var pair := Style.row(10)
	for each: Chunky in [_shed, _shelf]:
		each.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pair.add_child(each)
	_buttons.add_child(_down)
	_buttons.add_child(pair)
	foot(_buttons, 24 + inset.y)
	_down.pressed.connect(func() -> void: down.emit())
	_shed.pressed.connect(func() -> void: shed.emit())
	_shelf.pressed.connect(func() -> void: shelf.emit())
	_cog.pressed.connect(func() -> void: settings.emit())
	_count = game.money
	refresh()
	next_find()


func refresh() -> void:
	_card.show_depths(game.deepest, game.dave.deep)
	_shed.say("Shed", Style.money(game.money) + " to spend")
	_shelf.say("Shelf", "%d of %d found" % [game.found.size(), Catalogue.count()])
	_purse.visible = game.money > 0


## Deal with whatever's in the bucket, one thing at a time.
func next_find() -> void:
	refresh()
	if _sheet:
		_sheet.queue_free()
		_sheet = null
	_buttons.visible = game.bucket.is_empty()
	if game.bucket.is_empty():
		showing.emit("")
		slide_in(_buttons)
		return
	var it := game.bucket[0]
	showing.emit(it.id)
	_sheet = FindSheet.new()
	_sheet.it = it
	_sheet.game = game
	_sheet.now = now
	_sheet.below = inset.y
	foot(_sheet, 0, 0)
	_sheet.sell.connect(func() -> void:
		var much := game.sell(it, now)
		sold.emit(much)
		next_find())
	_sheet.keep.connect(func() -> void:
		game.keep(it)
		kept.emit(it.id)
		next_find())
	_sheet.sell_all.connect(func() -> void:
		var much := game.sell_all(now)
		sold.emit(much)
		next_find())
	slide_in(_sheet, Vector2(0, 60), 0.26)


func _process(delta: float) -> void:
	_count = move_toward(_count, game.money, maxf(absf(game.money - _count) * delta * 6.0, delta * 20.0))
	_money.text = Style.money(roundi(_count))
	_card.show_depths(game.deepest, game.dave.deep)
