class_name PrizePage
extends Page
## The prize shelf. Ducks you haven't won yet are grey shapes. Tap one you have for its story.

var _row := HBoxContainer.new()
var _picture := TextureRect.new()
var _name := Style.label("", Style.heavy, 27)
var _story := Style.label("", Style.plain, 22, Style.INK, true)
var _count := Style.label("", Style.strong, 22, Style.QUIET)
var _play: Play


func _init() -> void:
	super("Prizes")
	body.add_child(Style.label("Each new one makes every coin worth 1% more, for good.", Style.strong, 23, Style.INK, true))
	var shelf := PanelContainer.new()
	shelf.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 26, 18))
	body.add_child(shelf)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", -7)
	shelf.add_child(stack)
	_row.add_theme_constant_override("separation", 0)
	stack.add_child(_row)
	var plank := Panel.new()
	plank.custom_minimum_size.y = 18
	var wood := Style.sheet(Style.RASPBERRY, 6, 0)
	wood.border_width_bottom = 6
	wood.border_color = Style.RASPBERRY_DARK
	plank.add_theme_stylebox_override("panel", wood)
	stack.add_child(plank)
	var card := PanelContainer.new()
	card.custom_minimum_size.y = 176
	card.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 26, 20))
	body.add_child(card)
	var story := HBoxContainer.new()
	story.add_theme_constant_override("separation", 18)
	card.add_child(story)
	_picture.custom_minimum_size = Vector2(130, 130)
	_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	story.add_child(_picture)
	var words := VBoxContainer.new()
	words.alignment = BoxContainer.ALIGNMENT_CENTER
	words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	words.add_child(_name)
	words.add_child(_story)
	story.add_child(words)
	_count.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(_count)
	var later := Style.label("Rock, parrots, aliens and Nan’s china dogs are on the other four machines.", Style.plain, 20, Style.QUIET, true)
	later.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(later)


static func picture(prize: int) -> Texture2D:
	return load("res://art/duck_%d.png" % prize)


func show_play(play: Play) -> void:
	_play = play
	for old in _row.get_children():
		old.queue_free()
	for prize in Prizes.ALL.size():
		var duck := TextureButton.new()
		duck.texture_normal = picture(prize)
		duck.ignore_texture_size = true
		duck.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
		duck.custom_minimum_size = Vector2(0, 104)
		duck.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		duck.focus_mode = Control.FOCUS_NONE
		var have := prize in play.prizes
		duck.accessibility_name = Prizes.ALL[prize].name if have else "A duck you haven’t won"
		if not have:
			var grey := ShaderMaterial.new()
			grey.shader = preload("res://look/shape_only.gdshader")
			duck.material = grey
		duck.pressed.connect(func() -> void: _tell(prize))
		_row.add_child(duck)
	_tell(play.prizes[-1] if play.prizes else 0)
	_count.text = "%d of %d won. Prizes can’t be bought." % [play.prizes.size(), Prizes.ALL.size()]


func _tell(prize: int) -> void:
	var have := prize in _play.prizes
	_picture.texture = picture(prize)
	_picture.material = null
	if have:
		_name.text = Prizes.ALL[prize].name
		_story.text = Prizes.ALL[prize].line
		return
	var grey := ShaderMaterial.new()
	grey.shader = preload("res://look/shape_only.gdshader")
	_picture.material = grey
	_name.text = "Not yet"
	_story.text = "Wait for a duck on the shelf, then shove it off the front."
