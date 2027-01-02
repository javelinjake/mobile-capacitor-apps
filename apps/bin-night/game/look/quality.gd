class_name Quality
extends Node
## Keeps it smooth on whatever phone it's on. If it can't keep up, the garden's drawn with fewer dots and
## stretched, then the moon stops casting shadows, then the lights do. The words stay sharp.

const STEPS: Array[float] = [1.0, 0.82, 0.68, 0.55]
## The most dots across it's ever drawn with. More than this and you can't tell.
const WIDEST := 1080.0
const WANTED := 52.0
const WATCH := 2.0

var settings: Settings
var layer: CanvasLayer
var stage: Stage

var _step := 0
var _slow := 0
var _time := 0.0
var _frames := 0
var _label: Label


func _ready() -> void:
	get_viewport().size_changed.connect(_apply)
	_apply()


func _apply() -> void:
	var wide := float(DisplayServer.window_get_size().x)
	get_viewport().scaling_3d_scale = clampf(minf(1.0, WIDEST / maxf(wide, 1.0)) * STEPS[_step], 0.25, 1.0)
	if stage:
		stage.moon_shadows = _step < 2
		stage.shadows = _step < 3


func _process(delta: float) -> void:
	# A hiccup, like coming back from another app, says nothing about the phone.
	if delta > 0.5:
		return
	_time += delta
	_frames += 1
	if _time < WATCH:
		return
	var rate := _frames / _time
	_time = 0.0
	_frames = 0
	_slow = _slow + 1 if rate < WANTED else 0
	if _slow >= 2 and _step < STEPS.size() - 1:
		_slow = 0
		_step += 1
		_apply()
	_say(rate)


func _say(rate: float) -> void:
	if not settings or not settings.show_frames:
		if _label:
			_label.queue_free()
			_label = null
		return
	if not _label:
		_label = Ui.label(layer, "", 12, Ui.MOON, Ui.bold)
		_label.position = Vector2(14, 2)
	_label.text = "%d a second, %d%% of the dots. %s, %s" % [roundi(rate), roundi(get_viewport().scaling_3d_scale * 100.0), OS.get_model_name(), RenderingServer.get_video_adapter_name()]
