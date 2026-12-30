class_name PrizePage
extends Page
## The prize shelves, one for each machine. Prizes you haven't won yet are grey shapes. Tap one you have
## for its story and what it does, and to stand it on top of the machine.

## A prize has been stood on top, or taken down.
signal stood

const EACH_HIGH := 84.0

var _shelves := VBoxContainer.new()
var _picture := TextureRect.new()
var _name := Style.label("", Style.heavy, 26)
var _story := Style.label("", Style.plain, 21, Style.INK, true)
var _does := Style.label("", Style.strong, 21, Style.INK, true)
var _stand := Style.button("", Style.accent, Style.WHITE, 22, Style.heavy)
var _count := Style.label("", Style.strong, 21, Style.QUIET)
var _telling := 0
var _play: Play


func _init() -> void:
	super("Prizes", true)
	body.add_child(Style.label("Each one makes every coin worth 1% more. Stand any three on top of the machine and they help.", Style.strong, 21, Style.INK, true))
	_add_way_out()
	_shelves.add_theme_constant_override("separation", 9)
	body.add_child(_shelves)
	var card := PanelContainer.new()
	card.custom_minimum_size.y = 236
	card.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 26, 18))
	body.add_child(card)
	var all := VBoxContainer.new()
	all.add_theme_constant_override("separation", 10)
	card.add_child(all)
	var story := HBoxContainer.new()
	story.add_theme_constant_override("separation", 18)
	all.add_child(story)
	_stand.custom_minimum_size.y = 62
	_stand.pressed.connect(func() -> void:
		_play.stand(_telling)
		stood.emit()
		show_play(_play, _telling)
	)
	all.add_child(_stand)
	_picture.custom_minimum_size = Vector2(120, 120)
	_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	story.add_child(_picture)
	var words := VBoxContainer.new()
	words.alignment = BoxContainer.ALIGNMENT_CENTER
	words.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	words.add_child(_name)
	words.add_child(_story)
	words.add_child(_does)
	story.add_child(words)
	_count.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	body.add_child(_count)


func show_play(play: Play, telling := -1) -> void:
	_play = play
	show_way_out(play)
	for old in _shelves.get_children():
		old.queue_free()
	# Nobody mentions the ghost train until you've got the keys.
	var known := Machines.ALL.size() if play.owns_arcade() else Play.GHOST
	for machine in known:
		_shelves.add_child(_shelf(machine))
	_tell(telling if telling >= 0 else play.prizes[-1] if play.prizes else Prizes.number(play.machine, 0))
	_count.text = "%d of %d won. Prizes can’t be bought." % [play.prizes.size(), known * Prizes.EACH]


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
		made.material = grey()
	if prize in _play.standing:
		made.add_child(Rosette.new())
	made.pressed.connect(func() -> void: _tell(prize))
	return made


static func grey() -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = preload("res://look/shape_only.gdshader")
	return made


func _tell(prize: int) -> void:
	var have := prize in _play.prizes
	_picture.texture = Prizes.picture(prize)
	_picture.material = null if have else grey()
	_telling = prize
	_does.visible = have
	_stand.visible = have
	if have:
		_name.text = Prizes.find(prize).name
		_story.text = Prizes.find(prize).line
		_does.text = Prizes.find(prize).does
		var up := prize in _play.standing
		_stand.text = "Take it down" if up else "Stand it on top" if _play.standing.size() < Config.ROOM_ON_TOP else "Stand it on top, instead of %s" % Prizes.find(_play.standing[0]).name.to_lower()
		return
	_name.text = "Not yet"
	var machine := Prizes.machine_of(prize)
	if machine != _play.machine:
		_story.text = "That one’s on %s.%s" % [Machines.ALL[machine].name, " You can go back whenever you like." if machine in _play.broken else ""]
	else:
		_story.text = "Wait for one to land on the shelf, then shove it off the front."


## Pinned on the ones that are up on the machine.
class Rosette:
	extends Control

	func _init() -> void:
		set_anchors_preset(Control.PRESET_FULL_RECT)
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var at := Vector2(size.x - 17.0, 16.0)
		draw_circle(at, 13.0, Style.WHITE, true, -1, true)
		draw_circle(at, 11.0, Style.accent, true, -1, true)
		draw_polyline(PackedVector2Array([at + Vector2(-5, 2), at + Vector2(0, -4), at + Vector2(5, 2)]), Style.WHITE, 3.0, true)
