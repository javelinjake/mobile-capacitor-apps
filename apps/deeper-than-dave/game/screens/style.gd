class_name Style
## The game's colours, type and buttons. Sizes are for a screen 390 wide.

const DARK := Color("#1f1510")
const CARD := Color("#35241a")
const CARD_UP := Color("#4a3426")
const YELLOW := Color("#ffc83d")
const CREAM := Color("#ffd98a")
const WHITE := Color("#ffffff")
const QUIET := Color("#c9b39c")
const GREEN := Color("#8bbf4d")
const EDGE := 16.0

static var loud: FontFile = preload("res://fonts/BowlbyOne.ttf")
static var _words := {}


## The plain face, as heavy as you like.
static func plain(weight := 600) -> FontVariation:
	if not _words.has(weight):
		var made := FontVariation.new()
		made.base_font = preload("res://fonts/Figtree.ttf")
		made.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): weight}
		_words[weight] = made
	return _words[weight]


static func sheet(colour: Color, radius := 18, side := 16.0, up := 10.0) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = colour
	box.set_corner_radius_all(radius)
	box.corner_detail = 10
	box.content_margin_left = side
	box.content_margin_right = side
	box.content_margin_top = up
	box.content_margin_bottom = up
	return box


static func label(text: String, font: Font, size: int, colour := WHITE, wrap := false) -> Label:
	var made := Label.new()
	made.text = text
	made.add_theme_font_override("font", font)
	made.add_theme_font_size_override("font_size", size)
	made.add_theme_color_override("font_color", colour)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if wrap:
		made.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		made.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		made.add_theme_constant_override("line_spacing", 1)
	return made


static func title(text: String, size := 25, colour := WHITE, wrap := false) -> Label:
	return label(text, loud, size, colour, wrap)


static func words(text: String, size := 17, colour := WHITE, weight := 600, wrap := true) -> Label:
	return label(text, plain(weight), size, colour, wrap)


## Words that have to be read over the picture.
static func outlined(made: Label, wide := 8) -> Label:
	made.add_theme_color_override("font_outline_color", DARK)
	made.add_theme_constant_override("outline_size", wide)
	return made


static func gap(high: float) -> Control:
	var made := Control.new()
	made.custom_minimum_size = Vector2(0, high)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made


static func row(space := 10) -> HBoxContainer:
	var made := HBoxContainer.new()
	made.add_theme_constant_override("separation", space)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made


static func column(space := 4) -> VBoxContainer:
	var made := VBoxContainer.new()
	made.add_theme_constant_override("separation", space)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made


static func panel(colour := CARD, radius := 20, side := 14.0, up := 12.0) -> PanelContainer:
	var made := PanelContainer.new()
	made.add_theme_stylebox_override("panel", sheet(colour, radius, side, up))
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made


static func money(much: int) -> String:
	var text := str(absi(much))
	var made := ""
	while text.length() > 3:
		made = "," + text.right(3) + made
		text = text.left(-3)
	return "£" + text + made


## Depths have a decimal place near the top, where every one counts.
static func metres(deep: float) -> String:
	if deep < 100.0:
		return "%.1f m" % deep
	return money(floori(deep)).trim_prefix("£") + " m"


## How much of the top and bottom of the screen the phone keeps for itself, in the game's units.
static func insets(viewport: Viewport) -> Vector2:
	var whole := Vector2(DisplayServer.window_get_size())
	var safe := DisplayServer.get_display_safe_area()
	if whole.y <= 0.0 or not OS.has_feature("mobile"):
		return Vector2.ZERO
	var scale := viewport.get_visible_rect().size.y / whole.y
	return Vector2(maxf(safe.position.y, 0.0), maxf(whole.y - safe.end.y, 0.0)) * scale


static func picture(id: String, wide: float) -> TextureRect:
	var made := TextureRect.new()
	made.texture = Pictures.of(id)
	made.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	made.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	made.custom_minimum_size = Vector2(wide, wide)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made
