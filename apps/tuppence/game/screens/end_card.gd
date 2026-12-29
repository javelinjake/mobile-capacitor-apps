class_name EndCard
extends Control
## "You've broken it": slides up from the bottom once everything has poured out.

signal again_asked

var _panel := PanelContainer.new()
var _story := Style.label("", Style.plain, 25, Style.INK, true)
var _report := Style.label("", Style.plain, 19, Style.QUIET, true)
var _up := 0.0


func _init() -> void:
	visible = false
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_STOP
	var paper := Style.sheet(Style.WHITE, 34, 30, true)
	paper.corner_radius_bottom_left = 0
	paper.corner_radius_bottom_right = 0
	paper.expand_margin_bottom = 80
	_panel.add_theme_stylebox_override("panel", paper)
	add_child(_panel)
	var stack := VBoxContainer.new()
	stack.add_theme_constant_override("separation", 14)
	_panel.add_child(stack)
	stack.add_child(Style.gap(2))
	stack.add_child(Style.label("YOU’VE BROKEN IT", Style.bungee, 38))
	stack.add_child(_story)
	stack.add_child(Style.label("There’s a bigger one next door.", Style.heavy, 25))
	var next := Style.label("That’s the end of the playtest. Next door is the Golden Mile: ten pence pieces, sticks of rock and a tram line it shouldn’t be plugged into.", Style.plain, 22, Style.QUIET, true)
	stack.add_child(next)
	var again := Style.button("PLAY IT AGAIN")
	again.pressed.connect(func() -> void: again_asked.emit())
	stack.add_child(again)
	stack.add_child(_report)


func show_play(play: Play, swept: float, report: String) -> void:
	_story.text = "The third shelf went in. Then it all came out. You’ve swept up %s and one flip flop." % Money.say(swept)
	_report.text = "%s to break it. %d coins dropped, %d won, %d at once at best.\n%s" % [_clock(play.seconds), play.dropped, play.won, play.most_at_once, report]
	visible = true
	_up = 0.0


static func _clock(seconds: float) -> String:
	return "%d min %d s" % [int(seconds) / 60, int(seconds) % 60]


func _process(delta: float) -> void:
	if not visible:
		return
	_up = minf(_up + delta * 1.9, 1.0)
	var wide := minf(size.x, Style.WIDE + 40.0)
	var high := _panel.get_combined_minimum_size().y + Style.insets(get_viewport()).y
	_panel.size = Vector2(wide, high)
	_panel.position = Vector2((size.x - wide) / 2.0, size.y - high + high * pow(1.0 - _up, 3.0))
