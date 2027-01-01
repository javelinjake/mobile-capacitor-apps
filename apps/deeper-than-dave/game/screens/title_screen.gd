class_name TitleScreen
extends Screen
## The first thing anybody sees.

signal start


func _ready() -> void:
	var logo := TextureRect.new()
	logo.texture = preload("res://art/logo.webp")
	logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	logo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	logo.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	logo.offset_left = 34
	logo.offset_right = -34
	logo.offset_top = 34 + inset.x
	logo.offset_bottom = 290 + inset.x
	add_child(logo)
	var go := Chunky.make("Start digging", "", Style.YELLOW, 76, 26)
	foot(go, 34 + inset.y)
	go.pressed.connect(func() -> void: start.emit())
	slide_in(logo, Vector2(0, -160), 0.6)
	slide_in(go, Vector2(0, 90), 0.5)
