class_name PrizePage
extends Page
## The prize shelves, one for each machine. Prizes you haven't won yet are grey shapes. Tap one you have
## for its story.

const EACH_HIGH := 98.0

var _shelves := VBoxContainer.new()
var _picture := TextureRect.new()
var _name := Style.label("", Style.heavy, 26)
var _story := Style.label("", Style.plain, 21, Style.INK, true)
var _count := Style.label("", Style.strong, 21, Style.QUIET)
var _play: Play


func _init() -> void:
	super("Prizes")
	body.add_child(Style.label("Each new one makes every coin worth 1% more, for good.", Style.strong, 21, Style.INK, true))
	_shelves.add_theme_constant_override("separation", 9)
	body.add_child(_shelves)
	var card := PanelContainer.new()
	card.custom_minimum_size.y = 158
	card.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 26, 18))
	body.add_child(card)
	var story := HBoxContainer.new()
	story.add_theme_constant_override("separation", 18)
	card.add_child(story)
	_picture.custom_minimum_size = Vector2(120, 120)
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


func show_play(play: Play) -> void:
	_play = play
	for old in _shelves.get_children():
		old.queue_free()
	for machine in Machines.ALL.size():
		_shelves.add_child(_shelf(machine))
	_tell(play.prizes[-1] if play.prizes else Prizes.number(play.machine, 0))
	_count.text = "%d of %d won. Prizes can’t be bought." % [play.prizes.size(), Prizes.how_many()]


func _shelf(machine: int) -> Control:
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", -8)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 0)
	stack.add_child(row)
	for place in Prizes.EACH:
		row.add_child(_prize(Prizes.number(machine, place)))
	var plank := Panel.new()
	plank.custom_minimum_size.y = 14
	var wood := Style.sheet(Looks.ALL[machine].accent, 5, 0)
	wood.border_width_bottom = 5
	wood.border_color = Looks.ALL[machine].dark
	plank.add_theme_stylebox_override("panel", wood)
	stack.add_child(plank)
	return stack


func _prize(prize: int) -> TextureButton:
	var made := TextureButton.new()
	made.texture_normal = Prizes.picture(prize)
	made.ignore_texture_size = true
	made.stretch_mode = TextureButton.STRETCH_KEEP_ASPECT_CENTERED
	made.custom_minimum_size = Vector2(0, EACH_HIGH)
	made.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	made.focus_mode = Control.FOCUS_NONE
	var have := prize in _play.prizes
	made.accessibility_name = Prizes.find(prize).name if have else "A prize you haven’t won"
	if not have:
		made.material = _grey()
	made.pressed.connect(func() -> void: _tell(prize))
	return made


static func _grey() -> ShaderMaterial:
	var grey := ShaderMaterial.new()
	grey.shader = preload("res://look/shape_only.gdshader")
	return grey


func _tell(prize: int) -> void:
	var have := prize in _play.prizes
	_picture.texture = Prizes.picture(prize)
	_picture.material = null if have else _grey()
	if have:
		_name.text = Prizes.find(prize).name
		_story.text = Prizes.find(prize).line
		return
	_name.text = "Not yet"
	var machine := Prizes.machine_of(prize)
	if machine > _play.machine:
		_story.text = "That one’s on %s." % Machines.ALL[machine].name
	elif machine < _play.machine:
		_story.text = "It went when %s did. Next time round." % Machines.ALL[machine].name
	else:
		_story.text = "Wait for one to land on the shelf, then shove it off the front."
