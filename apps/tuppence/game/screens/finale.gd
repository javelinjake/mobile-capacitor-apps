class_name Finale
extends Control
## The end. The arcade's yours, there's 2p left, and you know what to do with it.

signal last_drop
signal home_asked

enum Part { WAITING, NEWS, DROP, CREDITS }

const SCROLLS := 68.0

var _part := Part.WAITING
var _news := Sheet.new()
var _story := Style.label("", Style.plain, 24, Style.INK, true)
var _numbers := Style.label("", Style.strong, 22, Style.QUIET, true)
var _ask := Style.label("Your lucky 2p. Tap the glass.", Style.heavy, 25, Style.WHITE)
var _roll := Label.new()
var _shade := ColorRect.new()
var _age := 0.0


func _init() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	_shade.color = Color(0.08, 0.02, 0.06, 0.0)
	_shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_shade)
	_ask.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_ask.add_theme_color_override("font_outline_color", Style.INK)
	_ask.add_theme_constant_override("outline_size", 12)
	add_child(_ask)
	_roll.add_theme_font_override("font", Style.heavy)
	_roll.add_theme_font_size_override("font_size", 26)
	_roll.add_theme_constant_override("line_spacing", 9)
	_roll.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_roll.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_roll)
	add_child(_news)
	_news.stack.add_child(Style.gap(2))
	_news.stack.add_child(Style.label("IT’S YOURS", Style.bungee, 48))
	_news.stack.add_child(_story)
	_news.stack.add_child(_numbers)
	_news.stack.add_child(Style.label("You’ve got 2p left. The lucky one.", Style.heavy, 26, Style.INK, true))
	var drop := Style.button("DROP IT IN")
	drop.pressed.connect(func() -> void:
		if _part == Part.NEWS:
			_part = Part.DROP
			_news.leave()
	)
	_news.stack.add_child(drop)
	_news.stack.add_child(Style.gap(4))


func begin(play: Play) -> void:
	visible = true
	_part = Part.NEWS
	_story.text = "The machines, the pier and the lease on the doughnut stall. Dad cried. He says it’s the wind."
	_numbers.text = "%s, %s and %s." % [EndCard.say_time(play.seconds), _many(play.dropped, "coin"), _many(play.prizes.size(), "prize")]
	_news.rise()


static func _many(count: int, what: String) -> String:
	return "%s %s%s" % [Money.commas(count), what, "" if count == 1 else "s"]


func is_waiting_for_drop() -> bool:
	return _part == Part.DROP


func _gui_input(event: InputEvent) -> void:
	if not (event is InputEventScreenTouch and event.pressed):
		return
	if _part == Part.DROP and _age > 0.5:
		_part = Part.CREDITS
		_age = 0.0
		last_drop.emit()
	elif _part == Part.CREDITS and _age > 6.0:
		home_asked.emit()


func roll(play: Play) -> void:
	_roll.text = "\n".join([
		"TUPPENCE", "", "", "Dropping the coins", "You", "", "Also dropping the coins", "Dad", "", "Dad’s mate", "Keith", "",
		"Ornaments", "Nan", "", "Electrics", "Nobody we can name", "", "Plumbing", "The sea", "", "Gravity", "On loan", "",
		"Security", "A seagull", "", "Lost property", "Two flip-flops, not a pair", "", "", "Coins dropped", Money.commas(play.dropped), "",
		"Real money lost", "None", "", "", "Made by", "Lewis Digital", "", "Runs on", "Godot Engine", "", "", "The pier is open till ten.", "Mind the step.", "", "", "And something’s making a noise", "round the back.",
	])


func _process(delta: float) -> void:
	if not visible:
		return
	_ask.visible = _part == Part.DROP
	_ask.size = Vector2(size.x, 40)
	_ask.position = Vector2(0, size.y * 0.30 + sin(_age * 4.0) * 5.0)
	_roll.visible = _part == Part.CREDITS and _age > 2.2
	if _part == Part.DROP or _part == Part.CREDITS:
		_age += delta
	if _part == Part.CREDITS:
		_shade.color.a = 0.72 * smoothstep(1.4, 2.6, _age)
		_roll.size.x = size.x
		_roll.position = Vector2(0, size.y - (_age - 2.2) * SCROLLS)
		if _roll.position.y + _roll.size.y < size.y * 0.35:
			home_asked.emit()
			set_process(false)
