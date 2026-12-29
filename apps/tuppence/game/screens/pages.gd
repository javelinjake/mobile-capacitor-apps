class_name Pages
extends CanvasLayer
## Everything that covers the machine: home, the prizes, the settings, next door, the cards that slide up
## and the end. It knows which is open and what the back button closes. The game decides what they do.

signal page_opened

var home: Home
var settings_page: SettingsPage
var prizes := PrizePage.new()
var next_door := NextDoorPage.new()
var end := EndCard.new()
var away := AwayCard.new()
var finale := Finale.new()
var curtain := Curtain.new()

var _play: Play
var _words := {
	"gambling": WordsPage.new(WordsPage.GAMBLING),
	"privacy": WordsPage.new(WordsPage.PRIVACY),
	"credits": WordsPage.credits(),
}


func _init(play: Play, settings: Settings) -> void:
	_play = play
	layer = 10
	home = Home.new(settings)
	settings_page = SettingsPage.new(settings)
	for page: Control in [end, away, finale, home, next_door, prizes, settings_page]:
		add_child(page)
	for page: Control in _words.values():
		add_child(page)
	add_child(curtain)
	home.prizes_asked.connect(open_prizes)
	home.settings_asked.connect(open_settings)
	settings_page.words_asked.connect(func(page: String) -> void: _open(_words[page]))


func open_prizes() -> void:
	prizes.show_play(_play)
	_open(prizes)


func open_settings() -> void:
	_open(settings_page)


func open_next_door() -> void:
	_open(next_door)


func _open(page: Page) -> void:
	page.open()
	page_opened.emit()


func _all() -> Array:
	return _words.values() + [settings_page, prizes, next_door]


## True while something is over the machine, so a tap isn't meant for it.
func is_covering() -> bool:
	return home.is_open() or away.is_up() or finale.visible or _all().any(func(page: Page) -> bool: return page.is_open())


## Closes whatever is on top. False if nothing was.
func go_back() -> bool:
	for page: Page in _all():
		if page.is_open():
			page.close()
			return true
	return false
