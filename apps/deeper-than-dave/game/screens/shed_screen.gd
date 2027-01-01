class_name ShedScreen
extends Page
## Things to buy, and what people are asking for.

signal bought(what: String)
signal down

const NAMES := {
	"bucket": ["Bigger bucket", "Bucket with a stripe", "Brass bucket", "Purple bucket"],
	"lamp": ["Brighter lamp", "Silver lamp", "Copper lamp", "Very bright lamp"],
	"winch": ["Faster winch", "Winch and an oil can", "Winch with a motor", "Winch off a ship"],
}

var game: Game
var now := 0
var _cards := {}


func _init() -> void:
	super()
	title = "Shed"


func _ready() -> void:
	purse = game.money
	super()
	keep_clear(100)
	var go := Chunky.make("Back down the hole", "", Style.YELLOW, 64, 21)
	foot(go, 24 + inset.y)
	go.pressed.connect(func() -> void: down.emit())


func fill() -> void:
	for what: String in ["tool", "bucket", "lamp", "winch"]:
		list.add_child(_card(what))
	list.add_child(_board())


func _says(what: String) -> String:
	var level: int = game.levels[what]
	match what:
		"tool":
			return "Digs %s, a %s at a time" % [_faster(Tools.speed(level + 1) / Tools.speed(level)), ["bit", "bit", "forkful", "ladleful", "trowelful", "forkful", "spadeful", "lump", "shovelful", "lump"][mini(level + 1, 9)]]
		"bucket":
			return "Holds %d, not %d" % [Config.bucket_holds(level + 1), Config.bucket_holds(level)]
		"lamp":
			return "See %.1f m into the walls" % Config.lamp_reach(level + 1)
	var deep := maxf(game.deepest, 5.0)
	var next := Config.ride_time(level + 1, deep)
	return "Up in %.1f secs, not %.1f" % [next, Config.ride_time(level, deep)]


static func _faster(times: float) -> String:
	if times >= 1.45:
		return "half as fast again"
	return "a third faster" if times >= 1.3 else "a fifth faster"


func _card(what: String) -> Control:
	var card := Style.panel(Style.CARD, 20, 12, 10)
	var inside := Style.row(10)
	card.add_child(inside)
	var next := int(game.levels[what]) + 1
	inside.add_child(ToolPicture.of(what, Tools.look(next) if what == "tool" else Config.look(next)))
	var text := Style.column(0)
	text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	text.add_child(Style.title(Tools.title(next) if what == "tool" else NAMES[what][Config.look(next)], 16, Style.WHITE, true))
	text.add_child(Style.words(_says(what), 15, Style.CREAM))
	inside.add_child(text)
	var can := game.can_buy(what)
	var buy := Chunky.make(Style.money(game.price(what)), "", Style.YELLOW if can else Style.CARD_UP, 52, 18)
	buy.custom_minimum_size.x = 80
	buy.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	if not can:
		buy.disabled = true
	inside.add_child(buy)
	buy.pressed.connect(func() -> void:
		if game.buy(what):
			show_purse(game.money)
			bought.emit(what)
			refill()
			_flash(what))
	_cards[what] = card
	return card


func _flash(what: String) -> void:
	var card: Control = _cards[what]
	await get_tree().process_frame
	if not is_instance_valid(card):
		return
	card.pivot_offset = card.size * 0.5
	card.modulate = Color(1.9, 1.7, 1.2)
	var move := card.create_tween().set_parallel()
	move.tween_property(card, "modulate", Color.WHITE, 0.4)
	card.scale = Vector2(1.04, 1.04)
	move.tween_property(card, "scale", Vector2.ONE, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


## The noticeboard, pinned up by the door.
func _board() -> Control:
	var card := PanelContainer.new()
	var paper := Style.sheet(Color("#fff3d2"), 6, 18, 14)
	paper.shadow_color = Color(0, 0, 0, 0.35)
	paper.shadow_size = 5
	paper.shadow_offset = Vector2(0, 3)
	card.add_theme_stylebox_override("panel", paper)
	card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var text := Style.column(2)
	card.add_child(text)
	text.add_child(Style.title("On the noticeboard", 17, Color("#b5413a")))
	var words := "Nothing today. Dave's put a card up saying he's deeper than you."
	if game.notice != "" and now < game.notice_until:
		var wants: Array = Catalogue.WANTED[game.notice]
		words = "%s %s. Pays double until %s." % [wants[0], wants[1], _day(game.notice_until - 3600)]
	text.add_child(Style.words(words, 17, Style.DARK, 600))
	card.draw.connect(func() -> void: card.draw_circle(Vector2(card.size.x * 0.5, 7), 6.5, Color("#e4572e"), true, -1, true))
	return card


static func _day(when: int) -> String:
	return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][Time.get_datetime_dict_from_unix_time(when).weekday]
