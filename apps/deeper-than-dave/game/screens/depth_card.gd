class_name DepthCard
extends PanelContainer
## How deep you are and how deep Dave is. Always on the screen, so there's no getting away from it.

var _yours := Style.title("0.0 m", 30)
var _his := Style.words("Dave's at 1.5", 16, Style.CREAM, 600, false)
var _shown := -1.0
var _pop := 0.0


func _ready() -> void:
	add_theme_stylebox_override("panel", Style.sheet(Color(Style.DARK, 0.92), 18, 16, 8))
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var box := Style.column(-6)
	add_child(box)
	box.add_child(_yours)
	box.add_child(_his)
	_yours.pivot_offset = Vector2(40, 20)


func show_depths(yours: float, daves: float) -> void:
	var text := Style.metres(yours)
	if text != _yours.text:
		_yours.text = text
	var his := "Dave's at %s" % (Style.metres(daves).trim_suffix(" m"))
	if his != _his.text:
		_his.text = his
	if yours > daves and _shown <= daves and _shown >= 0.0:
		_pop = 1.0
	_shown = yours


func _process(delta: float) -> void:
	if _pop > 0.0:
		_pop = maxf(_pop - delta * 1.6, 0.0)
		_yours.scale = Vector2.ONE * (1.0 + 0.18 * sin(_pop * PI * 3.0) * _pop)
		_yours.add_theme_color_override("font_color", Style.WHITE.lerp(Style.YELLOW, minf(_pop * 2.0, 1.0)))
