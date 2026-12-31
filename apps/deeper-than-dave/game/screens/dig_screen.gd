class_name DigScreen
extends Screen
## Down the hole: as little as will do, and all of it where a thumb can reach.

signal up
signal listen(on: bool)
signal whole
signal skip

var game: Game
var controls := Controls.new()

var _card := DepthCard.new()
var _whole := Chunky.round("long")
var _up := Chunky.make("Ride up", "0 of 2", Style.DARK, 60, 16)
var _listen := Chunky.make("Listen", "for Dave", Style.DARK, 56, 15)
var _skip := Chunky.make("Skip", "", Style.DARK, 52, 18)
var _hint := Style.panel(Color(Style.DARK, 0.92), 16, 16, 9)
var _hint_words := Style.words("", 17, Style.WHITE, 700)
var _hint_left := 0.0
var _hint_now := ""
var _news := Style.column(8)
var _floats: Array = []
var _throb := 0.0
var _heard := false


func _ready() -> void:
	controls.inset = inset
	controls.left_handed = left_handed
	controls.others = [_up, _listen, _whole]
	add_child(controls)
	pin(_card, Style.EDGE, 20 + inset.x, 0, false, left_handed)
	pin(_whole, Style.EDGE, 20 + inset.x, 52, false, not left_handed)
	pin(_listen, Style.EDGE, 84 + inset.x, 88, false, not left_handed)
	_up.anchor_left = 0.5
	_up.anchor_right = 0.5
	_up.anchor_top = 1.0
	_up.anchor_bottom = 1.0
	_up.offset_left = -48
	_up.offset_right = 48
	_up.offset_top = -92 - inset.y
	_up.offset_bottom = -32 - inset.y
	add_child(_up)
	_skip.custom_minimum_size.x = 116
	pin(_skip, Style.EDGE, 24 + inset.y, 116, true, not left_handed)
	_hint_words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_child(_hint_words)
	foot(_hint, 182 + inset.y, 40)
	_hint.modulate.a = 0.0
	_news.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	_news.offset_left = Style.EDGE
	_news.offset_right = -Style.EDGE - 94
	_news.offset_top = 104 + inset.x
	add_child(_news)
	_up.pressed.connect(func() -> void: up.emit())
	_whole.pressed.connect(func() -> void: whole.emit())
	_skip.pressed.connect(func() -> void: skip.emit())
	_listen.pressed.connect(func() -> void:
		_heard = not _heard
		listen.emit(_heard))


func riding(on: bool) -> void:
	for each: Control in [controls, _up, _listen, _whole]:
		each.visible = not on
	_skip.visible = on


func hearing(on: bool) -> void:
	_heard = on
	_listen.paint(Style.YELLOW if on else Style.DARK)
	_listen.say("Listen", "for Dave")
	var ink := Style.DARK if on else Style.WHITE
	_listen.main.add_theme_color_override("font_color", ink)
	_listen.small.add_theme_color_override("font_color", ink if on else Style.CREAM)


func hint(what: String, long := 4.0) -> void:
	_hint_left = long
	if what == _hint_now:
		return
	_hint_now = what
	_hint_words.text = what


func no_hint(what := "") -> void:
	if what == "" or what == _hint_now:
		_hint_left = 0.0


## A card near the top for something new, or a line of big words for somewhere deep.
func tell(title: String, line := "", id := "", long := 3.4) -> void:
	while _news.get_child_count() > 1:
		var old := _news.get_child(0)
		_news.remove_child(old)
		old.queue_free()
	var card := Style.panel(Color(Style.DARK, 0.92), 18, 12, 10)
	var inside := Style.row(10)
	card.add_child(inside)
	if id != "":
		inside.add_child(Style.picture(id, 62))
	var text := Style.column(-1)
	text.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	text.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	text.add_child(Style.title(title, 19, Style.YELLOW if id == "" else Style.WHITE, true))
	if line != "":
		text.add_child(Style.words(line, 16, Style.CREAM if id != "" else Style.WHITE))
	inside.add_child(text)
	_news.add_child(card)
	slide_in(card, Vector2(-40, 0), 0.28)
	await get_tree().create_timer(long).timeout
	if is_instance_valid(card):
		var go := card.create_tween()
		go.tween_property(card, "modulate:a", 0.0, 0.3)
		go.tween_callback(card.queue_free)


## A few words that rise off a spot on the screen.
func float_up(words: String, at: Vector2, colour := Style.WHITE, big := 20) -> void:
	var made := Style.outlined(Style.title(words, big, colour))
	add_child(made)
	made.position = at - made.get_minimum_size() * 0.5
	made.position.x = clampf(made.position.x, 10, maxf(size.x - made.get_minimum_size().x - 10, 10))
	_floats.append([made, 0.0, made.position.y])


func update(delta: float, full: bool) -> void:
	_card.show_depths(game.deep, game.dave.deep)
	_up.say("Ride up", "Full" if full else "%d of %d" % [game.bucket.size(), game.holds()])
	_up.paint(Style.YELLOW if full else Style.DARK)
	_up.main.add_theme_color_override("font_color", Style.DARK if full else Style.WHITE)
	_up.small.add_theme_color_override("font_color", Style.DARK if full else Style.CREAM)
	_throb = _throb + delta if full else 0.0
	_up.pivot_offset = _up.size * 0.5
	_up.scale = Vector2.ONE * (1.0 + 0.035 * maxf(sin(_throb * 5.0), 0.0))
	_hint_left -= delta
	if _hint_left <= 0.0:
		_hint_now = ""
	_hint.modulate.a = move_toward(_hint.modulate.a, 1.0 if _hint_left > 0.0 else 0.0, delta * 5.0)
	for n in range(_floats.size() - 1, -1, -1):
		var each: Array = _floats[n]
		each[1] += delta / 1.3
		var made: Label = each[0]
		made.position.y = each[2] - 54.0 * ease(each[1], 0.35)
		made.modulate.a = 1.0 - smoothstep(0.65, 1.0, each[1])
		if each[1] >= 1.0:
			made.queue_free()
			_floats.remove_at(n)
