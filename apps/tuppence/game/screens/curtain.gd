class_name Curtain
extends Control
## The card that comes up between machines: its number, its name, and then away.

const HOLDS := 1.3

var _shade := ColorRect.new()
var _number := Style.label("", Style.heavy, 24, Style.PAPER)
var _name := Style.label("", Style.bungee, 46, Style.WHITE, true)
var _age := 0.0


func _init() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	_shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	_shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_shade)
	for words: Label in [_number, _name]:
		words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		add_child(words)


func show_machine(machine: int) -> void:
	_shade.color = Style.accent_dark
	_number.text = "Round the back" if machine == Play.GHOST else "Machine %d of %d" % [machine + 1, Play.LAST + 1]
	_name.text = String(Machines.ALL[machine].name).to_upper()
	_age = 0.0
	visible = true


func _process(delta: float) -> void:
	if not visible:
		return
	# The first few frames after a machine loads are slow, and they shouldn't eat the card.
	_age += minf(delta, 0.05)
	var gone := clampf((_age - HOLDS) / 0.45, 0.0, 1.0)
	position.y = -size.y * gone * gone
	_number.size = Vector2(size.x, 30)
	_number.position = Vector2(0, size.y * 0.38)
	_name.size = Vector2(size.x - 60.0, 0)
	_name.position = Vector2(30, size.y * 0.38 + 38.0)
	visible = gone < 1.0
