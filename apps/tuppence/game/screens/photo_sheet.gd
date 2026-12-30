class_name PhotoSheet
extends Sheet
## The picture of your biggest fall yet, like one off the prom: on white card, with what it was written
## underneath. Keep it in your photos, or send it to somebody.

signal closed

## The size of the finished picture, in dots.
const CARD := Vector2(1080, 1350)

var _print := Print.new()
var _shown := Style.framed(null, Vector2(0, 0), 10)
var _send := Style.button("SEND IT")
var _keep := Style.button("Keep it in my photos", Style.BLUSH, Style.INK, 23, Style.heavy)
var _name := ""
## Where it went once it's been kept, so sending it twice doesn't keep it twice.
var _place: Variant = null


func _init() -> void:
	super()
	add_child(_print)
	_shown.custom_minimum_size = Vector2(0, 470)
	stack.add_child(_shown)
	_send.pressed.connect(func() -> void:
		if _put_away():
			Album.send(_place, "%s Tuppence, a seaside arcade." % _print.words)
	)
	_keep.pressed.connect(func() -> void:
		if _put_away():
			_keep.text = "It’s in your photos"
			_keep.disabled = true
	)
	var back := Style.link("Back to the machine")
	back.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	back.pressed.connect(leave)
	for part: Control in [_send, _keep, back]:
		stack.add_child(part)


func show_picture(picture: Texture2D, coins: int, machine: int) -> void:
	_place = null
	_name = "tuppence_%d_%d" % [coins, int(Time.get_unix_time_from_system())]
	_print.make(picture, coins, machine)
	(_shown.get_child(0) as TextureRect).texture = _print.get_texture()
	(_shown.get_child(0) as TextureRect).stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_send.visible = OS.has_feature("android") and Album.can_keep()
	_keep.visible = Album.can_keep()
	_keep.disabled = false
	_keep.text = "Keep it in my photos"
	rise()


func leave() -> void:
	super()
	closed.emit()


func _put_away() -> bool:
	if _place == null:
		_place = Album.keep(_print.get_texture().get_image(), _name)
	if _place == null:
		_keep.text = "That didn’t work, sorry"
	return _place != null


## Draws the finished picture, once.
class Print:
	extends SubViewport
	var words := ""
	var _picture := TextureRect.new()
	var _line := Style.label("", Style.heavy, 62)
	var _where := Style.label("", Style.strong, 36, Style.QUIET)
	var _name := Style.label("TUPPENCE", Style.bungee, 44, Style.RASPBERRY)

	func _init() -> void:
		size = Vector2i(PhotoSheet.CARD)
		render_target_update_mode = SubViewport.UPDATE_DISABLED
		var card := ColorRect.new()
		card.color = Color("#FFFDF8")
		card.size = PhotoSheet.CARD
		add_child(card)
		_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		_picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		_picture.position = Vector2(50, 50)
		_picture.size = Vector2(980, 1070)
		_picture.clip_contents = true
		_line.position = Vector2(54, 1146)
		_where.position = Vector2(56, 1238)
		_name.size = Vector2(980, 60)
		_name.position = Vector2(46, 1228)
		_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		for part: Control in [_picture, _line, _where, _name]:
			add_child(part)

	func make(picture: Texture2D, coins: int, machine: int) -> void:
		words = "%d coins in one go." % coins
		_picture.texture = picture
		_line.text = words
		_where.text = Machines.ALL[machine].name
		render_target_update_mode = SubViewport.UPDATE_ONCE
