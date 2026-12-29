class_name MoneyCard
extends HBoxContainer
## The top of the screen: what you have, what you're making, and the ways to the prizes and settings.

signal prizes_asked
signal settings_asked

const HIGH := 80.0
const BIGGEST := 38

var _money := Style.label("0p", Style.bungee, BIGGEST, Style.accent)
var _rate := Style.label("0p", Style.strong, 21, Style.INK)
var _prizes: Button
var _prize_count := Style.label("", Style.heavy, 17, Style.WHITE)
var _shown := 0.0
var _bump := 0.0
var _fitted: Array = []


func _init() -> void:
	add_theme_constant_override("separation", 10)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 24, 20, true))
	card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(card)
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	card.add_child(row)
	_money.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_money.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	row.add_child(_money)
	var making := VBoxContainer.new()
	making.alignment = BoxContainer.ALIGNMENT_CENTER
	making.add_theme_constant_override("separation", -3)
	making.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_rate.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	making.add_child(_rate)
	making.add_child(Style.label("a minute", Style.plain, 18, Style.QUIET))
	row.add_child(making)
	_prizes = _corner(null, "Prizes", prizes_asked)
	_prize_count.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT, Control.PRESET_MODE_MINSIZE, 5)
	_prize_count.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	_prize_count.grow_vertical = Control.GROW_DIRECTION_BEGIN
	_prize_count.add_theme_stylebox_override("normal", Style.sheet(Style.accent, 11, 7))
	_prizes.add_child(_prize_count)
	_corner(preload("res://art/icon_cog.svg"), "Settings", settings_asked).add_theme_color_override("icon_normal_color", Style.accent)


func _corner(picture: Texture2D, says: String, pressed: Signal) -> Button:
	var made := Button.new()
	made.custom_minimum_size = Vector2(HIGH, HIGH)
	made.focus_mode = Control.FOCUS_NONE
	made.icon = picture
	made.expand_icon = true
	made.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER
	made.tooltip_text = says
	made.accessibility_name = says
	for state: String in ["normal", "hover"]:
		made.add_theme_stylebox_override(state, Style.sheet(Style.WHITE, 24, 15, true))
	made.add_theme_stylebox_override("pressed", Style.sheet(Style.BLUSH, 24, 15))
	made.pressed.connect(func() -> void: pressed.emit())
	add_child(made)
	return made


func show_play(play: Play, delta: float) -> void:
	# The count runs up to the real amount rather than jumping.
	var behind := play.money - _shown
	_shown = play.money if absf(behind) < 1.0 else _shown + behind * (1.0 - exp(-14.0 * delta))
	_say(Money.say(_shown), Money.say(play.takings.a_minute()))
	_prizes.visible = play.setting("prize_every") > 0.0 or not play.prizes.is_empty()
	_prize_count.text = str(play.prizes.size())
	_prize_count.visible = not play.prizes.is_empty()
	_bump = move_toward(_bump, 0.0, delta * 5.0)
	_money.pivot_offset = Vector2(0, _money.size.y / 2.0)
	_money.scale = Vector2.ONE * (1.0 + _bump * 0.07)


## A fortune is written smaller, so it can't push the buttons off the screen.
func _say(money: String, rate: String) -> void:
	_money.text = money
	_rate.text = rate
	var others := 2 if _prizes.visible else 1
	var fitted := [money.length(), rate, others, size.x]
	if fitted == _fitted:
		return
	_fitted = fitted
	var room := size.x - others * (HIGH + 10.0) - (_rate.get_parent() as Control).get_combined_minimum_size().x - 52.0
	# Measured as eights, the widest number, so it doesn't twitch as it counts.
	var widest := ""
	for letter in money:
		widest += "8" if letter.is_valid_int() else letter
	var wide := Style.bungee.get_string_size(widest, HORIZONTAL_ALIGNMENT_LEFT, -1, BIGGEST).x
	_money.add_theme_font_size_override("font_size", clampi(floori(BIGGEST * room / maxf(wide, 1.0)), 18, BIGGEST))


func bump() -> void:
	_bump = 1.0


## Where the money is, for things that fly up to it.
func money_at() -> Vector2:
	return _money.global_position + Vector2(50, _money.size.y / 2.0)


## Shows the money as it is, without running up to it, and puts this machine's prize on the button.
func begin(play: Play) -> void:
	_shown = play.money
	_prizes.icon = load("res://art/prizes/%s_icon.png" % Prizes.kind_of(Prizes.number(play.machine, 0)))
