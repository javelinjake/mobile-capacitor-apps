class_name Ui
## The colours, the type, and the parts every screen's made of.

const DARK := Color("17261c")
const LEAF := Color("22382a")
const LIME := Color("e6f08c")
const SLIME := Color("8fe0c8")
const BEER := Color("e39a2a")
const BRICK := Color("a4583f")
const BAD := Color("ffb0a0")
const PALE := Color("bcd3b4")
const TRACK := Color("3a553f")
const WHITE := Color("ffffff")

## Sheets don't get wider than this on a tablet.
const WIDEST := 460.0

static var title: Font = load("res://fonts/AbrilFatface-Regular.ttf")
static var words: Font = load("res://fonts/Lato-Bold.ttf")
static var bold: Font = load("res://fonts/Lato-Black.ttf")
## What every button does as well as its own job. `Main` puts a sound and a buzz in here.
static var tapped: Callable


static func box(colour: Color, radius := 18, side := 0, top := -1) -> StyleBoxFlat:
	var made := StyleBoxFlat.new()
	made.bg_color = colour
	made.set_corner_radius_all(radius)
	made.corner_detail = 8
	made.content_margin_left = side
	made.content_margin_right = side
	made.content_margin_top = side if top < 0 else top
	made.content_margin_bottom = side if top < 0 else top
	return made


static func label(parent: Node, text: String, size: int, colour := WHITE, font: Font = null, align := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var made := Label.new()
	made.text = text
	made.add_theme_font_override("font", font if font else words)
	made.add_theme_font_size_override("font_size", size)
	made.add_theme_color_override("font_color", colour)
	made.add_theme_constant_override("line_spacing", 1)
	made.horizontal_alignment = align
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(made)
	return made


## Words that go on to another line when they run out of room.
static func para(parent: Node, text: String, size := 17, colour := PALE, font: Font = null) -> Label:
	var made := label(parent, text, size, colour, font)
	made.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return made


static func panel(parent: Node, colour := DARK, radius := 18, side := 14, top := -1) -> VBoxContainer:
	var back := PanelContainer.new()
	back.add_theme_stylebox_override("panel", box(colour, radius, side, top))
	parent.add_child(back)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 3)
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	back.add_child(stack)
	return stack


static func button(parent: Node, text: String, action: Callable, main := true) -> Button:
	var made := Button.new()
	made.text = text
	dress(made, LIME if main else LEAF, DARK if main else WHITE)
	made.custom_minimum_size.y = 64 if main else 52
	made.add_theme_font_size_override("font_size", 21 if main else 18)
	made.pressed.connect(_press.bind(action))
	parent.add_child(made)
	return made


static func dress(made: Button, back: Color, front: Color, radius := 18) -> void:
	made.focus_mode = Control.FOCUS_NONE
	made.add_theme_font_override("font", bold)
	for name: String in ["font_color", "font_hover_color", "font_pressed_color", "font_hover_pressed_color", "font_focus_color"]:
		made.add_theme_color_override(name, front)
	made.add_theme_color_override("font_disabled_color", Color(front, 0.45))
	made.add_theme_stylebox_override("normal", box(back, radius, 6))
	made.add_theme_stylebox_override("hover", box(back, radius, 6))
	made.add_theme_stylebox_override("pressed", box(back.darkened(0.14), radius, 6))
	made.add_theme_stylebox_override("disabled", box(Color(back, 0.55), radius, 6))


static func _press(action: Callable) -> void:
	if tapped:
		tapped.call()
	action.call()


static func bar(parent: Node, fill: Color, high: int) -> ProgressBar:
	var made := ProgressBar.new()
	made.show_percentage = false
	made.custom_minimum_size.y = high
	made.max_value = 1.0
	made.step = 0.001
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	made.add_theme_stylebox_override("background", box(TRACK, high / 2))
	made.add_theme_stylebox_override("fill", box(fill, high / 2))
	parent.add_child(made)
	return made


## A name on the left and a number on the right.
static func row(parent: Node, left: String, right: String, colour := WHITE) -> void:
	var line := HBoxContainer.new()
	line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(line)
	label(line, left, 18, PALE).size_flags_horizontal = Control.SIZE_EXPAND_FILL
	label(line, right, 18, colour, bold, HORIZONTAL_ALIGNMENT_RIGHT)


## Puts something in a corner, or along an edge. Leave out (as NAN) the sides it doesn't touch.
static func pin(what: Control, left: float, top: float, right: float, bottom: float) -> void:
	what.anchor_left = 1.0 if is_nan(left) else 0.0
	what.anchor_right = 0.0 if is_nan(right) else 1.0
	what.anchor_top = 1.0 if is_nan(top) else 0.0
	what.anchor_bottom = 0.0 if is_nan(bottom) else 1.0
	what.offset_left = -right if is_nan(left) else left
	what.offset_right = left if is_nan(right) else -right
	what.offset_top = -bottom if is_nan(top) else top
	what.offset_bottom = top if is_nan(bottom) else -bottom
	what.grow_horizontal = Control.GROW_DIRECTION_BEGIN if is_nan(left) else Control.GROW_DIRECTION_END
	what.grow_vertical = Control.GROW_DIRECTION_BEGIN if is_nan(top) else Control.GROW_DIRECTION_END


static func picture(parent: Node, file: String, size: Vector2) -> TextureRect:
	var made := TextureRect.new()
	made.texture = load("res://art/pictures/%s.png" % file)
	made.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	made.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	made.custom_minimum_size = size
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(made)
	return made


## "Night four", in letters small enough that "Night twenty-seven" still leaves room for the tin.
static func night_name(parent: Node, night: int) -> Label:
	return label(parent, Words.night(night), 24 if night <= 20 else 19, WHITE, title)
