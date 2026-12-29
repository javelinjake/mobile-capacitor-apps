class_name Hud
extends CanvasLayer
## Everything over the machine while you play: the money, the hopper, the shop and what pops out.

signal wanted(id: StringName)
signal hold_accepted
signal party_asked
signal bang_asked

## The fist turns up once you've bought something. There's enough to look at before that.
const FIST_AT := 1
const PARTY_ICONS: Array[Texture2D] = [
	preload("res://art/icon_tide.svg"), preload("res://art/icon_lights.svg"), preload("res://art/icon_cannon.svg"),
	preload("res://art/icon_meteor.svg"), preload("res://art/icon_handbag.svg"),
]

var money := MoneyCard.new()
var ready_row := ReadyRow.new()
var shop := Shop.new()
var pops := Pops.new()
var dare := DareCard.new()
var party := FunButton.new(PARTY_ICONS[0])
var fist := FunButton.new(preload("res://art/icon_fist.svg"))

var _root := Control.new()
var _hint := PanelContainer.new()
var _hint_words := Style.label("", Style.strong, 23, Style.INK, true)
var _offer := Style.button("Tired thumb? Hold to keep dropping", Style.WHITE, Style.INK, 21, Style.strong)
var _finger := Finger.new()
var _away := 0.0
var _clock := 0.0
var _hinting := false


func _init() -> void:
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	for part: Control in [ready_row, _finger, party, fist, money, shop, _hint, dare, pops, _offer]:
		_root.add_child(part)
	pops.set_anchors_preset(Control.PRESET_FULL_RECT)
	pops.arrived = money.bump
	party.visible = false
	party.pressed.connect(func() -> void: party_asked.emit())
	fist.visible = false
	fist.says = "Bang the glass"
	fist.ring = Color("#FF6A4D")
	fist.bounces = false
	fist.pressed.connect(func() -> void: bang_asked.emit())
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


## Dresses everything for this machine.
func begin(play: Play) -> void:
	money.begin(play)
	pops.coin = Looks.coin_picture(play.machine)
	ready_row.coin = pops.coin
	party.picture = PARTY_ICONS[play.machine]
	party.says = play.about().party.name
	_hint_words.text = "Tap the glass to drop a %s. They’re all free." % ["tuppence", "10p", "50p", "£2 coin", "tuppence"][play.machine]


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


func lay_out(table: Table, stage: Stage, delta: float) -> void:
	_clock += delta
	var play := table.play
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
	var lip := stage.on_screen(stage.lip)
	var scale_by := stage.scale_on_screen()
	ready_row.scale = Vector2.ONE * scale_by
	ready_row.position = lip - ready_row.size * scale_by / 2.0
	ready_row.modulate.a = 1.0 - _away
	ready_row.sulking = table.extras.glass.sulking > 0.0
	ready_row.show_ready(play.ready, delta)
	shop.show_play(play)
	var bottom := whole.y - maxf(Style.insets(get_viewport()).y, 6.0) - 4.0
	shop.size = Vector2(wide, 0)
	shop.position = Vector2(left, minf(stage.on_screen(stage.lip_foot).y + 6.0, bottom - shop.size.y) + 460.0 * gone)
	_hint.size = Vector2(410, 0)
	_hint.position = Vector2((whole.x - 410.0) / 2.0, whole.y * 0.355)
	_finger.position = Vector2(whole.x / 2.0, whole.y * 0.30 + sin(_clock * 4.0) * 9.0)
	_finger.queue_redraw()
	_offer.size = Vector2(430, 66)
	_offer.position = Vector2((whole.x - 430.0) / 2.0, lip.y - 116.0)
	_lay_out_fun(table, lip, scale_by, gone, delta)


## The party piece, the fist and Dad's dare.
func _lay_out_fun(table: Table, lip: Vector2, scale_by: float, gone: float, delta: float) -> void:
	var extras := table.extras
	var play := table.play
	var out := 214.0 * scale_by
	var down := Vector2(0, -64.0 * scale_by + 640.0 * gone)
	party.visible = play.has_party() and gone < 1.0
	party.position = lip + Vector2(-out, 0) + down - party.size / 2.0
	var going := extras.party_for >= 0.0
	party.is_ready = play.party_is_ready() and not going and extras.glass.sulking <= 0.0
	party.full = play.doubled / Config.DOUBLED_FOR if play.doubled > 0.0 else 0.0 if going else play.charge / play.about().party.takes
	party.tag = "GO" if party.is_ready else "x2" if play.doubled > 0.0 else ""
	fist.visible = play.owned.size() >= FIST_AT and gone < 1.0
	fist.position = lip + Vector2(out, 0) + down - fist.size / 2.0
	fist.is_ready = extras.glass.sulking <= 0.0
	fist.full = extras.glass.sulking / Config.SULKS_FOR if extras.glass.sulking > 0.0 else extras.glass.temper
	dare.show_dare(extras.dares, Prizes.a_kind(play.machine), delta)
	var wide := minf(_root.size.x - 84.0, 456.0)
	dare.size = Vector2(wide, 0)
	dare.position = Vector2((_root.size.x - wide) / 2.0, machine_top() + 44.0 - 260.0 * gone)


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
