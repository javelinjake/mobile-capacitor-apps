class_name ArcadePage
extends Page
## Every machine side by side: carry on with one, or go back to one you've broken, which has been mended.
## Once the arcade's yours this is what's left of the game, and there's nothing on it to buy.

signal machine_asked(number: int)
signal stall_asked(number: int)
signal fifty_asked
signal rattle_asked

const STALLS: Array[Dictionary] = [
	{"name": "Hook a duck", "best": "duck", "picture": "res://art/stalls/duck_card.png"},
	{"name": "Tin can alley", "best": "tins", "picture": "res://art/stalls/tin_card.png"},
]

var _play: Play
var _line := Style.label("", Style.strong, 21, Style.INK, true)
var _rattle := Style.button("SOMETHING’S RATTLING", Style.GOLD, Style.INK, 24)
var _machines := _grid()
var _fifty := FiftyCard.new()
var _stalls := _grid()


func _init() -> void:
	super("The arcade", true)
	body.add_child(_line)
	_rattle.pressed.connect(func() -> void: rattle_asked.emit())
	body.add_child(_rattle)
	body.add_child(_machines)
	_fifty.pressed.connect(func() -> void: fifty_asked.emit())
	body.add_child(_fifty)
	body.add_child(Style.label("Round the front", Style.heavy, 26))
	body.add_child(_stalls)
	body.add_child(Style.gap(10))


static func _grid() -> GridContainer:
	var made := GridContainer.new()
	made.columns = 2
	made.add_theme_constant_override("h_separation", 12)
	made.add_theme_constant_override("v_separation", 12)
	return made


func show_play(play: Play) -> void:
	_play = play
	name_page("Your arcade" if play.owns_arcade() else "The arcade")
	_line.text = _what_is_left(play)
	_rattle.visible = play.has_them_all() and not play.seen_all
	for grid: GridContainer in [_machines, _stalls]:
		for old in grid.get_children():
			old.queue_free()
	for number in Machines.ALL.size() if play.owns_arcade() else Play.GHOST:
		_machines.add_child(_machine(number))
	_fifty.show_play(play)
	_stalls.visible = play.machines_done() > 0
	for i in STALLS.size():
		var best := int(play.stalls.get(STALLS[i].best, 0.0))
		var card := _card(load(STALLS[i].picture), STALLS[i].name, "Best: %d" % best if best else "Have a go", true)
		card.pressed.connect(func() -> void: stall_asked.emit(i))
		_stalls.add_child(card)


static func _what_is_left(play: Play) -> String:
	if play.seen_all:
		return "All mended, all yours, and nothing to buy. Nan says turn the lights off when you leave."
	if play.has_them_all():
		return "That’s every prize there is. The Big Tuppence is making a noise."
	if play.owns_arcade():
		return "All mended, all yours, and nothing to buy. There are %d prizes still in there." % (Prizes.how_many() - play.prizes.size())
	return "Keith mends them overnight. Go back whenever you like for the prizes you missed."


func _machine(number: int) -> Button:
	var open := _play.is_open(number)
	var card := _card(Looks.art(number, "card.png"), Machines.ALL[number].name, _how_it_is(number), open)
	if open:
		card.pressed.connect(func() -> void: machine_asked.emit(number))
	return card


## Two short lines at most.
func _how_it_is(number: int) -> String:
	if not _play.is_open(number):
		return "Shut till %s breaks" % Machines.ALL[number - 1].name
	var found := _play.prizes.filter(func(prize: int) -> bool: return Prizes.machine_of(prize) == number).size()
	var prizes := "all 5 prizes" if found == Prizes.EACH else "%d of 5 prizes" % found
	if number == Play.GHOST and not _play.others.has(number) and _play.machine != number:
		return "Nobody’s been in for years"
	# One you've broken before can be played again from the start, and then it isn't mended until it breaks.
	if number == _play.machine:
		return ("Mended, " if _play.mended or _play.is_broken() else "You’re here, ") + prizes
	var kept: Dictionary = _play.others.get(number, {})
	return ("Mended, " if kept.get("mended", false) else "Half done, ") + prizes


## A picture with a name and a line under it, and all of it is the button.
static func _card(picture: Texture2D, name_of: String, line: String, open: bool) -> Button:
	var made := Button.new()
	made.focus_mode = Control.FOCUS_NONE
	made.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	made.custom_minimum_size.y = 222
	made.accessibility_name = "%s. %s" % [name_of, line]
	made.disabled = not open
	for state: String in ["normal", "hover", "disabled"]:
		made.add_theme_stylebox_override(state, Style.sheet(Style.WHITE, 24, 10, open))
	made.add_theme_stylebox_override("pressed", Style.sheet(Style.NOT_YET, 24, 10))
	var stack := VBoxContainer.new()
	stack.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 10)
	stack.add_theme_constant_override("separation", 3)
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	made.add_child(stack)
	var frame := Style.framed(picture, Vector2(0, 132), 16)
	stack.add_child(frame)
	stack.add_child(Style.label(name_of, Style.heavy, 22))
	var under := Style.label(line, Style.plain, 18, Style.QUIET, true)
	under.add_theme_constant_override("line_spacing", 0)
	stack.add_child(under)
	if not open:
		frame.modulate = Color(0.32, 0.27, 0.30)
	return made


## Today's fifty: which machine it's on, or how you did.
class FiftyCard:
	extends Button
	var _name := Style.label("Today’s fifty", Style.heavy, 25, Style.WHITE)
	var _line := Style.label("", Style.strong, 19, Style.WHITE, true)

	func _init() -> void:
		focus_mode = Control.FOCUS_NONE
		custom_minimum_size.y = 104
		for state: String in ["normal", "hover", "disabled"]:
			add_theme_stylebox_override(state, Style.sheet(Style.accent, 24, 20, true))
		add_theme_stylebox_override("pressed", Style.sheet(Style.accent_dark, 24, 20))
		var stack := VBoxContainer.new()
		stack.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 16)
		stack.alignment = BoxContainer.ALIGNMENT_CENTER
		stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
		stack.add_child(_name)
		stack.add_child(_line)
		add_child(stack)

	func show_play(play: Play) -> void:
		visible = play.machines_done() > 0
		disabled = play.fifty.is_done(Fifty.today())
		_line.text = say(play)
		accessibility_name = "%s. %s" % [_name.text, _line.text]

	static func say(play: Play) -> String:
		var today := Fifty.today()
		if play.fifty.is_done(today):
			return "You got %d. There’s another tomorrow." % play.fifty.score
		var where: String = Machines.ALL[Fifty.machine_for(today)].name
		var best := play.fifty.best(Fifty.machine_for(today))
		return "Fifty coins on %s. %s" % [where, "Your best is %d." % best if best else "See what you can get out."]
