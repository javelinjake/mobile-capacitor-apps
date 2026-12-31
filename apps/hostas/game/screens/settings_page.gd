class_name SettingsPage
extends Page
## Seven switches, and the way to get back what you've bought.

const SWITCHES: Array[Array] = [
	["sound", "Sound", "Crickets, munching and a hedgehog"],
	["buzz", "Buzz", "When you pick one up"],
	["tap_to_throw", "Tap to throw", "Tap a slug, then tap the fence. No flicking"],
	["slow_night", "Slow night", "Everybody takes twice as long"],
	["outlines", "Slugs with outlines", "A pale ring around each one"],
	["toy_cars", "Pretend they're toy cars", "Same game. No slugs"],
	["left_handed", "Left-handed", "Swaps your hands and the faster button"],
]
const FOR_TESTING: Array[Array] = [
	["show_flick", "Show my flick", "How fast it was and how far it went"],
	["show_frames", "Show the frame rate", "And what phone it is"],
]

var _list: VBoxContainer
var _said: Label


func _ready() -> void:
	_list = whole_page("Settings", main.close_page)
	_list.add_theme_constant_override("separation", 2)
	for one in SWITCHES:
		_switch(one)
	_gap(10)
	Ui.button(_list, "Get back what you bought", main.restore, false)
	_said = Ui.para(_list, "", 16)
	if main.shop.pretend:
		_testing()
	_gap(24)


func _gap(high: int) -> void:
	var gap := Control.new()
	gap.custom_minimum_size.y = high
	_list.add_child(gap)


func _switch(one: Array) -> void:
	var about: String = one[2]
	_list.add_child(Switch.new(one[1], about, main.settings.get(one[0]), func(on: bool) -> void:
		main.settings.set(one[0], on)
		main.settings_changed()))


func say(line: String) -> void:
	_said.text = line


## Only in test builds. None of this is in the one people buy.
func _testing() -> void:
	_gap(18)
	Ui.label(_list, "Only for testing", 24, Ui.WHITE, Ui.title)
	for one in FOR_TESTING:
		_switch(one)
	_gap(6)
	Ui.para(_list, "Go straight to an evening. It fills the tin, and it plays like you've been flinging them all summer.", 16)
	var grid := GridContainer.new()
	grid.columns = 5
	grid.add_theme_constant_override("h_separation", 6)
	grid.add_theme_constant_override("v_separation", 6)
	_list.add_child(grid)
	for night in range(1, Beds.NIGHTS + 1):
		var one := Ui.button(grid, str(night), main.jump_to.bind(night), false)
		one.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_gap(6)
	var bought := Ui.button(_list, "", func() -> void: pass, false)
	var say_bought := func() -> void: bought.text = "Pretend you haven't bought it" if main.game.bought else "Pretend you've bought it"
	say_bought.call()
	bought.pressed.connect(func() -> void:
		main.game.bought = not main.game.bought
		main.shop.paid = main.game.bought
		main.save()
		say_bought.call())
	_gap(2)
	var shop := Ui.button(_list, "", func() -> void: pass, false)
	var moods: Array[String] = ["yes", "no", "no signal", "waiting"]
	var say_shop := func() -> void: shop.text = "The pretend shop says: %s" % main.shop.mood
	say_shop.call()
	shop.pressed.connect(func() -> void:
		main.shop.mood = moods[(moods.find(main.shop.mood) + 1) % moods.size()]
		say_shop.call())
	Ui.para(_list, "Hostas %s" % ProjectSettings.get_setting("application/config/version"), 16)


func back() -> bool:
	main.close_page()
	return true
