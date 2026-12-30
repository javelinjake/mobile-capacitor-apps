class_name Style
## The game's colours, type and basic parts. Sizes are for a screen 540 wide.

const RASPBERRY := Color("#B31F4C")
const RASPBERRY_DARK := Color("#8A1238")
const INK := Color("#3A1408")
const QUIET := Color("#6B2E10")
const PAPER := Color("#FFF4EC")
const WHITE := Color("#FFFFFF")
const BLUSH := Color("#FFE3D8")
const PINK := Color("#FF9DB2")
const NOT_YET := Color("#F3D3CB")
const LINE := Color("#F0CFC5")
const OFF := Color("#C9A79C")
const COPPER := Color("#DE8650")
const COPPER_DARK := Color("#8F4520")
const GOLD := Color("#FFD84A")

## The colour of the machine you're on, and its darker and paler neighbours. See look/looks.gd.
static var accent := RASPBERRY
static var accent_dark := RASPBERRY_DARK
static var accent_pale := PINK

const WIDE := 540.0
const EDGE := 14.0

static var bungee: FontFile = preload("res://fonts/Bungee.ttf")
static var inline: FontFile = preload("res://fonts/BungeeInline.ttf")
static var plain: FontFile = preload("res://fonts/Outfit-500.ttf")
static var strong: FontFile = preload("res://fonts/Outfit-700.ttf")
static var heavy: FontFile = preload("res://fonts/Outfit-800.ttf")


static func wear(machine: int) -> void:
	var looks := Looks.ALL[machine]
	accent = looks.accent
	accent_dark = looks.dark
	accent_pale = looks.pale


static func sheet(colour: Color, radius := 22, pad := 18.0, shadow := false) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = colour
	box.set_corner_radius_all(radius)
	box.corner_detail = 10
	box.content_margin_left = pad
	box.content_margin_right = pad
	box.content_margin_top = pad * 0.6
	box.content_margin_bottom = pad * 0.6
	if shadow:
		box.shadow_color = Color(0.23, 0.03, 0.08, 0.28)
		box.shadow_size = 6
		box.shadow_offset = Vector2(0, 4)
	return box


static func label(text: String, font: Font, size: int, colour := INK, wrap := false) -> Label:
	var made := Label.new()
	made.text = text
	made.add_theme_font_override("font", font)
	made.add_theme_font_size_override("font_size", size)
	made.add_theme_color_override("font_color", colour)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if wrap:
		made.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		made.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		made.add_theme_constant_override("line_spacing", 4)
	return made


## A solid button that sinks a little when it's pressed.
static func button(text: String, colour := accent, ink := WHITE, size := 26, font: Font = null) -> Button:
	var made := Button.new()
	made.text = text
	made.focus_mode = Control.FOCUS_NONE
	made.custom_minimum_size = Vector2(0, 76)
	made.add_theme_font_override("font", font if font else bungee)
	made.add_theme_font_size_override("font_size", size)
	for state: String in ["font_color", "font_pressed_color", "font_hover_color", "font_hover_pressed_color", "font_disabled_color"]:
		made.add_theme_color_override(state, ink)
	for state: String in ["normal", "hover", "disabled"]:
		made.add_theme_stylebox_override(state, _raised(colour))
	made.add_theme_stylebox_override("pressed", _sunk(colour))
	made.add_theme_stylebox_override("hover_pressed", _sunk(colour))
	return made


static func _raised(colour: Color) -> StyleBoxFlat:
	var box := sheet(colour, 20, 18)
	box.border_width_bottom = 6
	box.border_color = colour.darkened(0.28)
	return box


static func _sunk(colour: Color) -> StyleBoxFlat:
	var box := sheet(colour.darkened(0.08), 20, 18)
	box.expand_margin_top = -4
	box.content_margin_top += 6
	return box


## A picture with rounded corners.
static func framed(picture: Texture2D, size: Vector2, radius := 18) -> Panel:
	var frame := Panel.new()
	frame.custom_minimum_size = size
	frame.clip_children = CanvasItem.CLIP_CHILDREN_ONLY
	frame.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_theme_stylebox_override("panel", sheet(WHITE, radius, 0))
	var inside := TextureRect.new()
	inside.texture = picture
	inside.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	inside.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	inside.set_anchors_preset(Control.PRESET_FULL_RECT)
	inside.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame.add_child(inside)
	return frame


## A link made of words, for things that aren't the main point of a screen.
static func link(text: String) -> LinkButton:
	var made := LinkButton.new()
	made.text = text
	made.focus_mode = Control.FOCUS_NONE
	made.custom_minimum_size = Vector2(0, 62)
	made.underline = LinkButton.UNDERLINE_MODE_ALWAYS
	made.add_theme_font_override("font", strong)
	made.add_theme_font_size_override("font_size", 23)
	for state: String in ["font_color", "font_pressed_color", "font_hover_color", "font_hover_pressed_color"]:
		made.add_theme_color_override(state, INK)
	return made


static func gap(high: float) -> Control:
	var made := Control.new()
	made.custom_minimum_size = Vector2(0, high)
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return made


static func stretch() -> Control:
	var made := gap(0)
	made.size_flags_vertical = Control.SIZE_EXPAND_FILL
	return made


## How much of the top and bottom of the screen the phone keeps for itself, in the game's units.
static func insets(viewport: Viewport) -> Vector2:
	var whole := Vector2(DisplayServer.window_get_size())
	var safe := DisplayServer.get_display_safe_area()
	if whole.y <= 0.0 or not OS.has_feature("mobile"):
		return Vector2.ZERO
	var scale := viewport.get_visible_rect().size.y / whole.y
	return Vector2(maxf(safe.position.y, 0.0), maxf(whole.y - safe.end.y, 0.0)) * scale
