class_name Quality
extends Node
## Keeps it smooth. If the phone can't hold its speed, the 3D is drawn a little smaller and scaled up;
## the words and buttons stay sharp. Also keeps the numbers for the playtest report.

const STEPS: Array[float] = [1.0, 0.82, 0.68, 0.55]
## More dots than this across is more than anyone can see, and costs the most.
const WIDEST := 1080.0
const WANTED := 52.0
const WATCH := 2.0

var slowest := 999.0

var _step := 0
var _frames := 0
var _time := 0.0
var _all_frames := 0
var _all_time := 0.0
var _slow_in_a_row := 0
var _label: Label


func _ready() -> void:
	_label = Style.label("", Style.strong, 16, Style.WHITE)
	_label.add_theme_color_override("font_outline_color", Color.BLACK)
	_label.add_theme_constant_override("outline_size", 6)
	var layer := CanvasLayer.new()
	layer.layer = 50
	add_child(layer)
	layer.add_child(_label)
	_apply()


func show_numbers(shown: bool) -> void:
	_label.visible = shown


func _apply() -> void:
	var across := float(DisplayServer.window_get_size().x)
	get_viewport().scaling_3d_scale = STEPS[_step] * minf(1.0, WIDEST / maxf(across, 1.0))


func _process(delta: float) -> void:
	_label.position = Vector2(20, get_viewport().get_visible_rect().size.y - 48)
	# A pause while the app was away isn't a slow frame.
	if delta > 0.5:
		return
	_frames += 1
	_time += delta
	if _time < WATCH:
		return
	var a_second := _frames / _time
	_all_frames += _frames
	_all_time += _time
	slowest = minf(slowest, a_second)
	_label.text = "%d frames a second, step %d of %d\n%s, %s" % [roundi(a_second), _step + 1, STEPS.size(), OS.get_model_name(), RenderingServer.get_video_adapter_name()]
	_slow_in_a_row = _slow_in_a_row + 1 if a_second < WANTED else 0
	if _slow_in_a_row >= 2 and _step < STEPS.size() - 1:
		_step += 1
		_slow_in_a_row = 0
		_apply()
	_frames = 0
	_time = 0.0


## For the end of a playtest.
func report() -> String:
	if _all_time <= 0.0:
		return ""
	return "%d frames a second on average, %d at the slowest. Picture size %d of %d. %s, %s" % [roundi(_all_frames / _all_time), roundi(slowest), _step + 1, STEPS.size(), OS.get_model_name(), RenderingServer.get_video_adapter_name()]
