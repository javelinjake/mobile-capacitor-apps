class_name DareCard
extends PanelContainer
## Dad's dare. It hangs from the top of the glass: first he says you can't, then it counts, then he pays
## up or he doesn't.

signal accepted

const LOST_LINES: Array[String] = ["Told you.", "Never mind, love.", "I’d have done it.", "We’ll say no more about it."]
const WON_LINES: Array[String] = ["Well I never.", "Beginner’s luck.", "Your nan was the same.", "I’m not upset."]

var _says := Style.label("", Style.strong, 21, Style.INK, true)
var _go: Button
var _bar := Bar.new()
var _shown := 0.0
var _verdict := 0.0
var _turn := 0


func _init() -> void:
	add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 22, 16, true))
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	visible = false
	var stack := VBoxContainer.new()
	stack.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stack.add_theme_constant_override("separation", 6)
	add_child(stack)
	var row := HBoxContainer.new()
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_theme_constant_override("separation", 12)
	stack.add_child(row)
	_says.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	row.add_child(_says)
	_go = Style.button("WATCH ME", Style.accent, Style.WHITE, 18)
	_go.custom_minimum_size = Vector2(134, 58)
	_go.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_go.pressed.connect(func() -> void: accepted.emit())
	row.add_child(_go)
	_bar.custom_minimum_size = Vector2(0, 14)
	stack.add_child(_bar)


func show_dare(dares: Dares, prize: String, delta: float) -> void:
	_verdict = maxf(_verdict - delta, 0.0)
	var asking := dares.state == Dares.State.OFFERED
	var going := dares.state == Dares.State.RUNNING
	if asking:
		_says.text = "Dad reckons you can’t %s." % dares.words(prize)
	elif going:
		_says.text = "%s, %d seconds left" % [_so_far(dares), ceili(dares.left)]
	if asking or going:
		_verdict = 0.0
	_go.visible = asking
	_bar.visible = going
	_bar.time = dares.left / maxf(dares.seconds, 1.0)
	_bar.done = float(dares.done) / maxf(dares.target, 1.0) if dares.kind != Dares.Kind.HANDS_OFF else 0.0
	_shown = move_toward(_shown, 1.0 if asking or going or _verdict > 0.0 else 0.0, delta * 4.0)
	visible = _shown > 0.0
	modulate.a = _shown


static func _so_far(dares: Dares) -> String:
	var count := "%d of %d" % [mini(dares.done, dares.target), dares.target]
	match dares.kind:
		Dares.Kind.HANDS_OFF:
			return "Hands off"
		Dares.Kind.PRIZE:
			return "Get it off the shelf"
		Dares.Kind.SIDE:
			return "%s down the %s" % [count, "left" if dares.side < 0 else "right"]
		Dares.Kind.AT_ONCE:
			return "Best so far %s" % count
	return count


func say_verdict(won: bool) -> void:
	_turn += 1
	_verdict = 2.6
	_says.text = "“%s”" % (WON_LINES if won else LOST_LINES)[_turn % 4]


func is_asking() -> bool:
	return visible and _go.visible


## How far you've got along the top, and how long is left along the bottom.
class Bar:
	extends Control
	var time := 1.0
	var done := 0.0

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _process(_delta: float) -> void:
		queue_redraw()

	func _draw() -> void:
		draw_rect(Rect2(0, 0, size.x, 8), Style.NOT_YET)
		draw_rect(Rect2(0, 0, size.x * clampf(done, 0, 1), 8), Style.accent)
		draw_rect(Rect2(0, 10, size.x * clampf(time, 0, 1), 4), Style.OFF)
