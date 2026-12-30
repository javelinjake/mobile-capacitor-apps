class_name FiftyGo
extends MachineGo
## Today's fifty, being played. See rules/fifty.gd.

## Once the last one's gone in: how long to wait after anything's come out, and the longest to wait at all.
const QUIET := 4.0
const MOST := 16.0

var _today := Fifty.today()
var _go := Fifty.Go.new(_today)
var _heap := Heap.new()
var _since_last := 0.0
var _since_win := 0.0


func own_play() -> Play:
	# The pile too, so it really is the same for everybody.
	_random.seed = hash(_today)
	return _go


func about() -> Dictionary:
	return {
		"name": "Today’s fifty", "best": "fifty", "one": "coin back", "many": "coins back",
		"how": "Fifty coins on %s. No hopper, no Dad and nothing on top. Everybody’s machine is the same today." % _go.about().name,
		"first": "That’s the one to beat. There’s another tomorrow, if you fancy it.",
	}


func _ready() -> void:
	super()
	_heap.coin = Looks.art(_go.machine, "coin.png")
	_over.add_child(_heap)
	_over.move_child(_heap, 0)
	_fingers.tapped.connect(_drop)
	_table.way.happened.connect(func(what: StringName, at: Vector3) -> void:
		_sounds.once({&"lamp": "lamp", &"star": "star", &"on_time": "on_time", &"chest_opened": "chest", &"chest_came": "chest_came"}[what], -7.0)
		_stage.show_of.bits.sparks(at, 8)
	)
	Route.set_out(self)


func room_below() -> float:
	return 296.0


func left() -> String:
	return "%d left" % int(_go.ready)


func _drop(spot: Vector2) -> void:
	if _table.drop_at(_stage.aim(spot)):
		_sounds.once("slot", -11.0, randf_range(0.95, 1.06))
		_haptics.drop()
		_since_last = 0.0


func _coin_won(coin: Coin, first: bool) -> void:
	super(coin, first)
	_since_win = 0.0
	if part == Part.GOING:
		_haptics.win()


func _process(delta: float) -> void:
	if part == Part.GOING:
		score = _go.score()
		_heap.left = int(_go.ready)
		_since_last += delta
		_since_win += delta
		if _go.ready < 1.0 and _since_last > QUIET and (_since_win > QUIET or _since_last > MOST):
			finish()
	super(delta)


func finish() -> void:
	part = Part.OVER
	_sounds.once("whistle", -9.0)
	_haptics.big_fall()
	var best := _play.fifty.best(_go.machine)
	_play.fifty.finish(_today, score)
	_save()
	await get_tree().create_timer(1.1).timeout
	_sounds.once("tada", -8.0)
	_after.show_go(about(), score, best, 0.0, _go.machine)
	_after.once_only()


## The fifty, laid out on the counter under the machine, and going.
class Heap:
	extends Control

	const ACROSS := 10

	var coin: Texture2D
	var left := Fifty.COINS:
		set(now):
			if now != left:
				left = now
				queue_redraw()

	func _init() -> void:
		set_anchors_preset(Control.PRESET_FULL_RECT)
		mouse_filter = Control.MOUSE_FILTER_IGNORE

	func _draw() -> void:
		var gap := minf((minf(size.x, Style.WIDE + 40.0) - Style.EDGE * 2.0) / ACROSS, 50.0)
		var rows := ceili(float(Fifty.COINS) / ACROSS)
		var corner := Vector2(size.x / 2.0 - gap * ACROSS / 2.0, size.y - Style.insets(get_viewport()).y - gap * rows - 34.0)
		for i in Fifty.COINS:
			@warning_ignore("integer_division")
			var at := corner + Vector2(i % ACROSS + 0.5, i / ACROSS + 0.5) * gap
			if i < left:
				draw_texture_rect(coin, Rect2(at - Vector2.ONE * gap * 0.46, Vector2.ONE * gap * 0.92), false)
			else:
				draw_circle(at, gap * 0.16, Color(Style.INK, 0.12))
