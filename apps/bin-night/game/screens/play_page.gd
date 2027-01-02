class_name PlayPage
extends Page
## What's on the screen while you're at it: how many bones, how loud you've been, whether anybody's looking, and
## the buttons.

const SAY_FOR := 7.0
const WIDEST_LINE := 320.0

var pads: Pads

var _bones: Label
var _alert: PanelContainer
var _alert_says: Label
var _alert_bar: ProgressBar
var _noise: PanelContainer
var _noise_bar: ProgressBar
var _help: PanelContainer
var _help_says: Label
var _shown := ""
var _line := ""
var _line_left := 0.0
var _perched := 0.0
var _shout: PanelContainer
var _shout_from := Vector3.INF
var _was_red := false


func _ready() -> void:
	pads = Pads.new(main.settings)
	add_child(pads)
	pads.paused.connect(func() -> void:
		Ui.tapped.call()
		main.pause())
	var top := Ui.panel(self, Ui.MIDNIGHT, 16, 14, 9)
	top.add_theme_constant_override("separation", -2)
	Ui.pin(top.get_parent(), 12, 12, NAN, NAN)
	Ui.label(top, Words.name_of(main.place), 20, Ui.WHITE, Ui.title)
	_bones = Ui.label(top, "", 16, Ui.STARS, Ui.bold)
	_make_alert()
	_make_noise()
	_make_help()


func _make_alert() -> void:
	var stack := Ui.panel(self, Ui.OI, 16, 14, 10)
	stack.add_theme_constant_override("separation", 6)
	_alert = stack.get_parent()
	_alert.custom_minimum_size.x = 186
	Ui.pin(_alert, 12, 88, NAN, NAN)
	_alert_says = Ui.label(stack, "", 18, Ui.MIDNIGHT, Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
	_alert_bar = Ui.bar(stack, Ui.MIDNIGHT, 10)
	_alert_bar.add_theme_stylebox_override("background", Ui.box(Color("ffb3a2"), 5))
	_alert.visible = false


func _make_noise() -> void:
	var stack := Ui.panel(self, Ui.MIDNIGHT, 16, 14, 9)
	stack.add_theme_constant_override("separation", 6)
	_noise = stack.get_parent()
	_noise.custom_minimum_size.x = 172
	Ui.label(stack, "Noise", 16, Ui.WHITE, Ui.bold)
	_noise_bar = Ui.bar(stack, Ui.MOON, 11)


func _make_help() -> void:
	_help = PanelContainer.new()
	_help.add_theme_stylebox_override("panel", Ui.box(Ui.MIDNIGHT, 16, 16, 10))
	_help.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_help)
	_help_says = Ui.label(_help, "", 18, Ui.WHITE, Ui.bold, HORIZONTAL_ALIGNMENT_CENTER)
	_help.visible = false


## A line of help, for a bit.
func say(line: String, seconds := SAY_FOR) -> void:
	_line = line
	_line_left = seconds


## Somebody's shouted, from over there.
func shout(what: String, from: Vector3) -> void:
	_shout_from = from
	var stack := Ui.panel(self, Ui.OI, 20, 18, 8)
	_shout = stack.get_parent()
	Ui.label(stack, what, 40, Ui.MIDNIGHT, Ui.title)
	_shout.scale = Vector2.ONE * 0.2
	await get_tree().process_frame
	if is_instance_valid(_shout):
		_shout.pivot_offset = _shout.size * 0.5
		create_tween().tween_property(_shout, "scale", Vector2.ONE, 0.32).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)


func _process(delta: float) -> void:
	var night := main.night
	if not night:
		return
	_bones.text = Words.so_far(night)
	_show_alert(night)
	_show_noise(night)
	_teach(night, delta)
	_line_left -= delta
	var now := Words.urgent(night) if night.over == Night.Over.NOT_YET else ""
	if not now and _line_left > 0.0 and night.over == Night.Over.NOT_YET:
		now = _line
	_show_help(now)
	if _shout and _shout_from != Vector3.INF:
		var point := main.stage.eye.unproject_position(_shout_from) - global_position
		_shout.position = Vector2(clampf(point.x - _shout.size.x * 0.5, 12.0, size.x - _shout.size.x - 12.0), clampf(point.y - _shout.size.y - 24.0, 92.0, size.y * 0.5))


func _show_alert(night: Night) -> void:
	var over := night.over != Night.Over.NOT_YET
	var looked_at := night.seen > 0.02
	var anybody := looked_at or night.watching > 0.0 and not night.garden.sat_up or Watch.any_lit(night) or night.stirred > 0.0 or night.peering > 0.0
	_alert.visible = not over and (looked_at or night.hidden and anybody or night.hidden and night.sneaking)
	if not _alert.visible:
		return
	var hidden := night.hidden
	_alert_says.text = "You’re hidden" if hidden else "Somebody’s looking"
	_alert_bar.visible = not hidden
	_alert_bar.value = night.seen
	if _was_red == hidden:
		_was_red = not hidden
		_alert.add_theme_stylebox_override("panel", Ui.box(Ui.STARS if hidden else Ui.OI, 16, 14, 10))
		_alert.reset_size()


func _show_noise(night: Night) -> void:
	_noise_bar.value = night.noise / 100.0
	var fill: StyleBoxFlat = _noise_bar.get_theme_stylebox("fill")
	fill.bg_color = Ui.OI if night.noise >= Loud.WAKE else Ui.MOON
	var left := main.settings.left_handed
	_noise.position = Vector2(size.x - _noise.size.x - 12.0 if left else 12.0, size.y - pads.top_of(left) - _noise.size.y - 10.0)


func _show_help(line: String) -> void:
	_help.visible = line != ""
	if not line:
		return
	if line != _shown:
		_shown = line
		_help_says.text = in_two(line, minf(WIDEST_LINE, size.x - 56.0))
		_help.reset_size()
	_help.position = Vector2((size.x - _help.size.x) * 0.5, minf(_noise.position.y, size.y - maxf(pads.top_of(true), pads.top_of(false)) - 8.0) - _help.size.y - 8.0)


## Broken into lines that fit, as near the same length as they'll go.
static func in_two(line: String, widest: float) -> String:
	var long := _wide(line)
	if long <= widest:
		return line
	var words := line.split(" ")
	var best := line
	var least := INF
	for i in range(1, words.size()):
		var top := " ".join(words.slice(0, i))
		var low := " ".join(words.slice(i))
		var wide := maxf(_wide(top), _wide(low))
		if wide < least:
			least = wide
			best = top + "\n" + (low if _wide(low) <= widest else in_two(low, widest))
	return best


static func _wide(line: String) -> float:
	return Ui.bold.get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, 18).x


## The two things nobody'd guess, the first time they'd be any use.
func _teach(night: Night, delta: float) -> void:
	_perched = _perched + delta if night.back > 0.0 and night.on != &"" else 0.0
	if night.bin_under() >= 0 and absf(night.vx) < 0.3 and night.garden.brick_on(night.bin_under()) < 0:
		if main.tell_once("lid"):
			say("Hold Sneak to lift the lid quietly", 5.0)
	elif _perched > 1.6 and main.place > 0 and main.tell_once("drop"):
		say("Sneak and Jump together drops you off a fence", 5.0)


func back() -> bool:
	main.pause()
	return true


## Far enough up that two lines of help fit between the grass and everything under your thumbs.
func soil() -> float:
	if not pads:
		return super()
	var left := main.settings.left_handed
	var under := maxf(pads.top_of(not left) + 92.0, pads.top_of(left) + 146.0)
	return clampf(under / maxf(size.y, 1.0), 0.30, 0.46)
