class_name LongScreen
extends Screen
## The whole-hole view: the map, a line about how deep that is, and a button to put it in your photos.

signal back
signal photo(picture: Image, words: String)

var game: Game
var ground: Ground
var _map := LongMap.new()
var _camera := Chunky.round("camera", Style.YELLOW, 60)


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	_map.game = game
	_map.ground = ground
	_map.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(_map)
	var leave := Chunky.round("back")
	pin(leave, Style.EDGE, 20 + inset.x, 52)
	leave.pressed.connect(func() -> void: back.emit())
	var box := Style.panel(Color(Style.DARK, 0.92), 18, 16, 10)
	box.add_child(Style.words(caption(), 18, Style.WHITE, 700))
	foot(box, 24 + inset.y)
	box.offset_right = -Style.EDGE - 72
	pin(_camera, Style.EDGE, 24 + inset.y, 60, true, true)
	_camera.pressed.connect(_take)
	modulate.a = 0.0
	create_tween().tween_property(self, "modulate:a", 1.0, 0.2)


func caption() -> String:
	return "%s. %s" % [Style.metres(game.deepest).replace(" m", " metres"), Heights.caption(game.deepest)]


func _process(_delta: float) -> void:
	_map.work()


## A tidy one for sending to people, with the name on it and none of the buttons.
func _take() -> void:
	if not _map.done:
		_map.work(2000000)
	_camera.disabled = true
	var view := SubViewport.new()
	view.size = Vector2i(1080, 1920)
	view.size_2d_override = Vector2i(390, 693)
	view.size_2d_override_stretch = true
	view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(view)
	var map := LongMap.new()
	map.game = game
	map.ground = ground
	map.size = Vector2(390, 693)
	view.add_child(map)
	map.work(4000000)
	var logo := TextureRect.new()
	logo.texture = preload("res://art/logo.webp")
	logo.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	logo.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	logo.position = Vector2(232, 560)
	logo.size = Vector2(146, 120)
	view.add_child(logo)
	var box := Style.panel(Color(Style.DARK, 0.92), 16, 14, 9)
	var words := Style.words(caption(), 16, Style.WHITE, 700)
	words.custom_minimum_size.x = 172
	box.add_child(words)
	view.add_child(box)
	await get_tree().process_frame
	box.reset_size()
	box.position = Vector2(14, 679 - box.size.y)
	for n in 2:
		await RenderingServer.frame_post_draw
	photo.emit(view.get_texture().get_image(), caption())
	view.queue_free()
	_camera.disabled = false
