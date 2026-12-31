class_name Pages
extends Control
## The screens that open over whatever's going on: the shed, the shelf, the settings and the whole hole.

signal bought
signal go_down
signal start_again
signal closed

const VERSION_LINE := "Deeper Than Dave %s. A playtest, so there's no shop and nothing to pay."

var settings: Settings
var sounds: Sounds
var haptics: Haptics
## The one that's open.
var page: Screen


func _init(set_: Settings, noise: Sounds, buzz: Haptics) -> void:
	settings = set_
	sounds = noise
	haptics = buzz
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)


func _open(fresh: Screen) -> void:
	if page:
		fresh.free()
		return
	sounds.play("tap", -14.0)
	haptics.tap()
	page = fresh
	page.inset = Style.insets(get_viewport())
	page.left_handed = settings.on.left
	page.connect("back", close)
	add_child(page)


func close() -> void:
	if not page:
		return
	sounds.play("tap", -16.0)
	page.queue_free()
	page = null
	closed.emit()


func shed(game: Game, now: int) -> void:
	var screen := ShedScreen.new()
	screen.game = game
	screen.now = now
	screen.bought.connect(func(_what: String) -> void:
		sounds.play("buy", -7.0)
		haptics.buy()
		bought.emit())
	screen.down.connect(func() -> void:
		close()
		go_down.emit())
	_open(screen)


func shelf(game: Game) -> void:
	var screen := ShelfScreen.new()
	screen.game = game
	_open(screen)


func change_settings() -> void:
	var screen := SettingsScreen.new()
	screen.settings = settings
	screen.about = VERSION_LINE % ProjectSettings.get_setting("application/config/version")
	screen.start_again.connect(func() -> void:
		close()
		start_again.emit())
	_open(screen)


func whole(game: Game, ground: Ground) -> void:
	var screen := LongScreen.new()
	screen.game = game
	screen.ground = ground
	screen.photo.connect(_on_photo)
	_open(screen)


func _on_photo(picture: Image, words: String) -> void:
	sounds.play("buy", -10.0)
	var place: Variant = Album.keep(picture, "deeper-than-dave-%d" % int(Time.get_unix_time_from_system()))
	if place != null:
		Album.send(place, words + " Deeper Than Dave.")
