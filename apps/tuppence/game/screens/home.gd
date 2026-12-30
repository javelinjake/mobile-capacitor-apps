class_name Home
extends Control
## The first screen: the pier at sunset, how much of it is saved, and one big button that carries on
## where you left off.

signal play_asked
signal prizes_asked
signal settings_asked
signal arcade_asked
signal fifty_asked

const PICTURE := preload("res://art/title.png")
const NUMBERS: Array[String] = ["No", "One", "Two", "Three", "Four", "Five"]

var _picture := TextureRect.new()
var _logo := Logo.new()
var _panel := PanelContainer.new()
var _goal := Style.label("Save the pier", Style.heavy, 24)
var _price := Style.label("£2,000,000", Style.heavy, 24, Style.RASPBERRY)
var _bar := Broken.new()
var _line := Style.label("", Style.strong, 20, Style.QUIET, true)
var _play := Style.button("", Style.RASPBERRY, Style.WHITE, 30)
var _where := Style.label("", Style.plain, 20, Style.QUIET)
var _more := HBoxContainer.new()
var _prizes: Button
var _arcade: Button
var _fifty := Style.button("", Style.GOLD, Style.INK, 22, Style.heavy)
var _leaving := -1.0
var _clock := 0.0


func _init(settings: Settings) -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	clip_contents = true
	_picture.texture = PICTURE
	_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	_picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_picture)
	_logo.settings = settings
	add_child(_logo)
	var paper := Style.sheet(Style.PAPER, 34, 26, true)
	paper.corner_radius_bottom_left = 0
	paper.corner_radius_bottom_right = 0
	paper.expand_margin_bottom = 80
	_panel.add_theme_stylebox_override("panel", paper)
	add_child(_panel)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 10)
	_panel.add_child(stack)
	stack.add_child(Style.gap(2))
	var goal := HBoxContainer.new()
	_goal.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	goal.add_child(_goal)
	goal.add_child(_price)
	stack.add_child(goal)
	stack.add_child(_bar)
	stack.add_child(_line)
	_play.custom_minimum_size.y = 92
	_play.pressed.connect(func() -> void:
		if _leaving < 0.0:
			play_asked.emit()
	)
	stack.add_child(_play)
	_where.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stack.add_child(_where)
	_fifty.custom_minimum_size.y = 64
	_fifty.pressed.connect(func() -> void: fifty_asked.emit())
	stack.add_child(_fifty)
	_more.add_theme_constant_override("separation", 12)
	_arcade = _small("Arcade", arcade_asked)
	_prizes = _small("Prizes", prizes_asked)
	_small("Settings", settings_asked)
	stack.add_child(_more)


func _small(says: String, asked: Signal) -> Button:
	var made := Style.button(says, Style.WHITE, Style.INK, 22, Style.heavy)
	made.custom_minimum_size.y = 64
	made.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	made.pressed.connect(func() -> void: asked.emit())
	_more.add_child(made)
	return made


func show_play(play: Play) -> void:
	var broken := play.machines_done()
	_bar.broken = broken
	_line.text = "%s broken, %s to go." % [_machines(broken), NUMBERS[Play.LAST + 1 - broken].to_lower()] if broken else "Five machines. Break them all."
	_prizes.visible = not play.prizes.is_empty()
	_prizes.text = "Prizes  %d" % play.prizes.size()
	# The big button goes there once the pier's yours.
	_arcade.visible = broken > 0 and not (play.owns_arcade() and play.is_broken())
	_fifty.visible = broken > 0 and not play.fifty.is_done(Fifty.today())
	_fifty.text = "Today’s fifty: %s" % Machines.ALL[Fifty.machine_for(Fifty.today())].name
	if play.owns_arcade():
		_goal.text = "The pier’s yours"
		_price.text = "Paid"
		_line.text = "Dad’s put a sign up. It’s spelt wrong."
	if play.owns_arcade() and play.is_broken():
		_play.text = "YOUR ARCADE"
		_where.text = "%d of %d prizes" % [play.prizes.size(), Prizes.how_many()]
	elif play.is_broken():
		_play.text = "GO NEXT DOOR"
		_where.text = "%s is waiting" % Machines.ALL[play.machine + 1].name
	elif play.mended:
		_play.text = String(play.about().name).to_upper()
		_where.text = "Mended. %d of 5 prizes found" % (Prizes.EACH - play.missing_here().size())
	else:
		_play.text = String(play.about().name).to_upper()
		_where.text = "%s, %d of %d upgrades bought" % ["Round the back" if play.machine == Play.GHOST else "Machine %d of 5" % (play.machine + 1), play.owned.size(), play.upgrades().size()] if play.seconds > 0.0 else "Every drop is free. You can’t lose money."
	_leaving = -1.0
	visible = true


static func _machines(many: int) -> String:
	return "%s machine%s" % [NUMBERS[many], "" if many == 1 else "s"]


## Slides away to show the machine.
func go() -> void:
	_leaving = maxf(_leaving, 0.0)


func is_open() -> bool:
	return visible and _leaving < 0.0


func _process(delta: float) -> void:
	if not visible:
		return
	_clock += delta
	if _leaving >= 0.0:
		_leaving += delta * 1.7
		if _leaving >= 1.0:
			visible = false
	var gone := pow(clampf(_leaving, 0.0, 1.0), 2.0)
	var inset := Style.insets(get_viewport())
	var wide := minf(size.x, Style.WIDE + 40.0)
	var high := _panel.get_combined_minimum_size().y + inset.y
	_panel.size = Vector2(wide, high)
	_panel.position = Vector2((size.x - wide) / 2.0, size.y - high + (high + 40.0) * gone)
	# A slow drift, so the picture isn't quite still.
	var drift := sin(_clock * 0.25) * 9.0
	_picture.position = Vector2(-12.0 + drift, -size.y * gone - 6.0)
	_picture.size = size + Vector2(24, 12)
	_logo.position = Vector2(size.x / 2.0, inset.x + 128.0 - size.y * gone * 1.1)


## Five lights, one for each machine, lit in its own colour once it's broken.
class Broken:
	extends Control
	var broken := 0:
		set(value):
			broken = value
			queue_redraw()

	func _init() -> void:
		custom_minimum_size = Vector2(0, 18)
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var many := Play.LAST + 1
		var each := (size.x - 8.0 * (many - 1)) / many
		for i in many:
			var colour: Color = Looks.ALL[i].accent if i < broken else Style.NOT_YET
			draw_style_box(Style.sheet(colour, 9, 0), Rect2(i * (each + 8.0), 0, each, 18))
