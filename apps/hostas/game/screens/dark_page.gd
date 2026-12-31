class_name DarkPage
extends Page
## The night. Everything on it's round the edges, because the middle's where the slugs are.

const NEWS_FOR := 3.0
const PAD := 16.0

var _count: Label
var _time: ProgressBar
var _grip: ProgressBar
var _hands: Label
var _news_box: Control
var _news: Label
var _news_left := 0.0
var _readout: Label
var _faster: Button
var _hands_box: Control


func _ready() -> void:
	var summer := main.game.summer
	var top := Ui.panel(self, Ui.DARK, 18, 14, 10)
	top.add_theme_constant_override("separation", 5)
	Ui.pin(top.get_parent(), 12, 12, NAN, NAN)
	Ui.night_name(top, summer.night)
	_count = Ui.label(top, "", 16, Ui.PALE)
	_time = Ui.bar(top, Ui.LIME, 10)
	_time.custom_minimum_size.x = 178
	var stop := main.round_button(self, Marks.pause(), main.pause)
	Ui.pin(stop, NAN, 12, 12, NAN)
	var left := main.settings.left_handed
	var hands := Ui.panel(self, Ui.DARK, 18, 14, 10)
	hands.add_theme_constant_override("separation", 7)
	_hands_box = hands.get_parent()
	Ui.pin(_hands_box, NAN if left else 12.0, NAN, 12.0 if left else NAN, 16)
	_hands = Ui.label(hands, "Hands", 16, Ui.WHITE, Ui.bold)
	_grip = Ui.bar(hands, Ui.SLIME, 12)
	_grip.custom_minimum_size.x = 132
	_faster = Ui.button(self, "Faster", _go_faster, false)
	Ui.dress(_faster, Ui.DARK, Ui.WHITE)
	_faster.custom_minimum_size = Vector2(104, 58)
	Ui.pin(_faster, 12.0 if left else NAN, NAN, NAN if left else 12.0, 16)
	_build_news()
	if main.settings.show_flick:
		_readout = Ui.label(self, "", 15, Ui.PALE, Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
		Ui.pin(_readout, 0, NAN, 0, 84)
	main.speed = 1
	if summer.night == 1:
		tell("Tap one, then tap the fence" if main.settings.tap_to_throw else "Grab one and flick it over the fence", 7.0)


func _build_news() -> void:
	var stack := Ui.panel(self, Ui.DARK, 16, 16, 10)
	_news_box = stack.get_parent()
	_news_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_news = Ui.label(stack, "", 17, Ui.WHITE, Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
	_news_box.modulate.a = 0.0
	_news_box.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_news.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	Ui.pin(_news_box, 0, NAN, 0, 110)
	_news_box.anchor_left = 0.5
	_news_box.anchor_right = 0.5


func tell(line: String, long := NEWS_FOR) -> void:
	var font := _news.get_theme_font("font")
	var letters := _news.get_theme_font_size("font_size")
	var whole := font.get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, letters).x + 4.0
	# If it won't go on one line, two about the same length.
	var room := main.room_size().x - 24.0 - PAD * 2.0
	var wide := whole if whole <= room else minf(whole * 0.5 + 46.0, room)
	var high := font.get_multiline_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, wide, letters).y + 4.0
	_news.text = line
	_news.custom_minimum_size = Vector2(wide, high)
	_news_box.offset_left = -wide * 0.5 - PAD
	_news_box.offset_right = wide * 0.5 + PAD
	_news_box.offset_top = _news_box.offset_bottom - high - PAD
	_news_left = long


func flicked(speed: float, metres: float) -> void:
	if _readout:
		_readout.text = "%d a second. %.1f m" % [roundi(speed), metres]


func _go_faster() -> void:
	main.speed = 1 if main.speed > 1 else 3
	_faster.text = "Slower" if main.speed > 1 else "Faster"


func _process(delta: float) -> void:
	_news_left = maxf(0.0, _news_left - delta)
	_news_box.modulate.a = clampf(_news_left * 3.0, 0.0, 1.0)
	var night := main.night
	if not night:
		return
	_count.text = Words.about(night, main.settings.toy_cars)
	_time.value = night.time / Night.LONG
	_grip.value = lerpf(_grip.value, night.grip / Night.GRIP, 1.0 - exp(-delta * 14.0))
	var slimy := night.grip < 1.0
	_hands.text = "Too slimy" if slimy else "Hands"
	_hands.add_theme_color_override("font_color", Ui.BAD if slimy else Ui.WHITE)


## A shake, for when you try and pick one up and can't.
func shake_hands() -> void:
	var move := create_tween()
	var home := _hands_box.position.x
	for by: float in [7.0, -6.0, 4.0, 0.0]:
		move.tween_property(_hands_box, "position:x", home + by, 0.05)


func pressed_garden(spot: Vector2, point: Vector2) -> void:
	main.hand.press(spot, point)


func dragged_garden(spot: Vector2, point: Vector2) -> void:
	main.hand.drag(spot, point)


func let_go_garden(spot: Vector2, point: Vector2) -> void:
	main.hand.let_go(spot, point)


func lost_touch() -> void:
	main.hand.drop()


func back() -> bool:
	main.pause()
	return true


func clear_part() -> Rect2:
	return Rect2(0, 100, size.x, size.y - 100 - 84)
