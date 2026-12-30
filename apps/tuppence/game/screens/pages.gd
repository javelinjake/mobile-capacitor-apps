class_name Pages
extends CanvasLayer
## Everything that covers the machine: home, the prizes, the settings, next door, the cards that slide up
## and the end. It knows which is open and what the back button closes. The game decides what they do.

signal page_opened
signal fifty_asked

var home: Home
var settings_page: SettingsPage
var prizes := PrizePage.new()
var next_door := NextDoorPage.new()
var arcade := ArcadePage.new()
var end := EndCard.new()
var away := AwayCard.new()
var finale := Finale.new()
var curtain := Curtain.new()
var scratch := ScratchPage.new()
var photo := PhotoSheet.new()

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
	for page: Control in [end, away, finale, photo, scratch, home, next_door, arcade, prizes, settings_page]:
		add_child(page)
	for page: Control in _words.values():
		add_child(page)
	add_child(curtain)
	home.prizes_asked.connect(open_prizes)
	home.settings_asked.connect(open_settings)
	home.arcade_asked.connect(open_arcade)
	home.fifty_asked.connect(fifty_asked.emit)
	arcade.fifty_asked.connect(fifty_asked.emit)
	for page: Page in [prizes, settings_page]:
		page.another_asked.connect(func() -> void:
			open_arcade()
			page.close()
		)
	settings_page.words_asked.connect(func(page: String) -> void: _open(_words[page]))


func open_prizes() -> void:
	prizes.show_play(_play)
	_open(prizes)


func open_settings() -> void:
	settings_page.show_way_out(_play)
	_open(settings_page)


## Slides over the machine, or is there already when a scene starts on it.
func open_arcade(at_once := false) -> void:
	arcade.show_play(_play)
	if at_once:
		arcade.open_at_once()
	else:
		_open(arcade)


func open_next_door() -> void:
	_open(next_door)


func _open(page: Page) -> void:
	page.open()
	page_opened.emit()


func _all() -> Array:
	return _words.values() + [settings_page, prizes, arcade, next_door]


## True while something is over the machine, so a tap isn't meant for it.
func is_covering() -> bool:
	return home.is_open() or away.is_up() or finale.visible or scratch.is_up() or photo.is_up() or _all().any(func(page: Page) -> bool: return page.is_open())


## True until the last of it has slid away, so it would be in a photo.
func is_in_the_picture() -> bool:
	return is_covering() or ([home, away, scratch, photo, curtain] + _all()).any(func(page: Control) -> bool: return page.visible)


## Closes whatever is on top. False if nothing was.
func go_back() -> bool:
	if photo.is_up():
		photo.leave()
		return true
	for page: Page in _all():
		if page.is_open():
			page.close()
			return true
	return false
