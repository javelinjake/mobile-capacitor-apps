class_name Hud
extends CanvasLayer
## Everything over the machine while you play: the money, the hopper, the shop and what pops out.

signal wanted(id: StringName)
signal hold_accepted

var money := MoneyCard.new()
var ready_row := ReadyRow.new()
var shop := Shop.new()
var pops := Pops.new()

var _root := Control.new()
var _hint := PanelContainer.new()
var _hint_words := Style.label("Tap the glass to drop a tuppence. They’re all free.", Style.strong, 23, Style.INK, true)
var _offer := Style.button("Tired thumb? Hold to keep dropping", Style.WHITE, Style.INK, 21, Style.strong)
var _finger := Finger.new()
var _away := 0.0
var _clock := 0.0
var _hinting := false


func _init() -> void:
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	for part: Control in [ready_row, _finger, money, shop, _hint, pops, _offer]:
		_root.add_child(part)
	pops.set_anchors_preset(Control.PRESET_FULL_RECT)
	pops.arrived = money.bump
	shop.wanted.connect(func(id: StringName) -> void: wanted.emit(id))
	_hint.add_theme_stylebox_override("panel", Style.sheet(Style.WHITE, 22, 20, true))
	_hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_hint_words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_child(_hint_words)
	_hint.visible = false
	_offer.visible = false
	_offer.pressed.connect(func() -> void:
		_offer.visible = false
		hold_accepted.emit()
	)


func hint(shown: bool) -> void:
	_hinting = shown
	_hint.visible = shown
	_finger.visible = shown


func offer_hold() -> void:
	_offer.visible = true
	get_tree().create_timer(12.0).timeout.connect(func() -> void: _offer.visible = false)


## Slides everything off, for the end.
func leave() -> void:
	hint(false)
	_offer.visible = false
	_away = 0.001


## The top of the space the machine can use, in the game's units.
func machine_top() -> float:
	return Style.insets(get_viewport()).x + 12.0 + MoneyCard.HIGH + 6.0


## How much of the bottom the shop needs.
func shop_high() -> float:
	return Shop.ROW_HIGH * Config.OFFERS + 16.0 + 12.0 + maxf(Style.insets(get_viewport()).y, 6.0)


## `lip` is the middle of the machine's front edge on screen, and `lip_foot` the bottom of it.
func lay_out(play: Play, lip: Vector2, lip_foot: float, scale_by: float, delta: float) -> void:
	_clock += delta
	var whole := _root.size
	if _away > 0.0:
		_away = minf(_away + delta * 1.6, 1.0)
	var gone := _away * _away
	var wide := minf(whole.x, Style.WIDE + 40.0) - Style.EDGE * 2.0
	var left := (whole.x - wide) / 2.0
	money.position = Vector2(left, Style.insets(get_viewport()).x + 12.0 - 190.0 * gone)
	money.size = Vector2(wide, MoneyCard.HIGH)
	money.show_play(play, delta)
	pops.target = money.money_at()
	ready_row.scale = Vector2.ONE * scale_by
	ready_row.position = lip - ready_row.size * scale_by / 2.0
	ready_row.modulate.a = 1.0 - _away
	ready_row.show_ready(play.ready, delta)
	shop.show_play(play)
	var bottom := whole.y - maxf(Style.insets(get_viewport()).y, 6.0) - 4.0
	shop.size = Vector2(wide, 0)
	shop.position = Vector2(left, minf(lip_foot + 6.0, bottom - shop.size.y) + 460.0 * gone)
	_hint.size = Vector2(410, 0)
	_hint.position = Vector2((whole.x - 410.0) / 2.0, whole.y * 0.355)
	_finger.position = Vector2(whole.x / 2.0, whole.y * 0.30 + sin(_clock * 4.0) * 9.0)
	_finger.queue_redraw()
	_offer.size = Vector2(430, 66)
	_offer.position = Vector2((whole.x - 430.0) / 2.0, lip.y - 116.0)


## A pulsing ring that says "tap here".
class Finger:
	extends Control
	var _clock := 0.0

	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		visible = false

	func _process(delta: float) -> void:
		_clock = fmod(_clock + delta, 1.2)

	func _draw() -> void:
		var t := _clock / 1.2
		draw_arc(Vector2.ZERO, 16.0 + 42.0 * t, 0, TAU, 40, Color(1, 1, 1, 1.0 - t), 6.0, true)
		draw_circle(Vector2.ZERO, 15.0, Color(1, 1, 1, 0.92), true, -1, true)
