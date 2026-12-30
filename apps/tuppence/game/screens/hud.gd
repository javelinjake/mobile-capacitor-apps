class_name Hud
extends CanvasLayer
## Everything over the machine while you play: the money, the hopper, the shop and what pops out.

signal wanted(id: StringName)
signal hold_accepted
signal party_asked
signal bang_asked
signal photo_asked

## The fist turns up once you've bought something. There's enough to look at before that.
const FIST_AT := 1
## What to do, the first time you see each machine. Each plays its own way: see coins/way.gd.
const HINTS: Array[String] = [
	"Tap the glass to drop a tuppence. They’re all free.",
	"Drop one through a lit gap. It pays double and lights up more of the front.",
	"There’s a chest in there. Shove it over the edge.",
	"They float. Slide your finger, or tilt the phone, and catch the stars.",
	"Two shelves. Drop on the side that’s lit up and it pays double.",
	"Save some up, wait for the train and tip the lot in.",
]
const PARTY_ICONS: Array[Texture2D] = [
	preload("res://art/icon_tide.svg"), preload("res://art/icon_lights.svg"), preload("res://art/icon_cannon.svg"),
	preload("res://art/icon_meteor.svg"), preload("res://art/icon_handbag.svg"), preload("res://art/icon_ghost.svg"),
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
var _snap := Snap.new()
var _away := 0.0
var _clock := 0.0
var _hinting := false


func _init() -> void:
	_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)
	for part: Control in [ready_row, _finger, party, fist, money, shop, _hint, dare, pops, _offer, _snap]:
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
	_snap.pressed.connect(func() -> void:
		_snap.put_away()
		photo_asked.emit()
	)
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
	ready_row.lucky = LuckyCoin.small(play.lucky)
	_hint_words.text = HINTS[play.machine]


func hint(shown: bool) -> void:
	_hinting = shown
	_hint.visible = shown
	_finger.visible = shown


## The picture of the biggest fall yet, in the corner for a while. Tap it to look.
func show_photo(picture: Texture2D, coins: int) -> void:
	if _away <= 0.0:
		_snap.show_picture(picture, coins)


## Everything but the money popping up steps out of the picture, or back in.
func pose(on: bool) -> void:
	for part: Control in [party, fist, dare, _hint, _finger, _offer]:
		part.modulate.a = 0.0 if on else 1.0


func offer_hold() -> void:
	_offer.visible = true
	get_tree().create_timer(12.0).timeout.connect(func() -> void: _offer.visible = false)


## Slides everything off, for the end.
func leave() -> void:
	hint(false)
	_offer.visible = false
	_snap.put_away()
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
	ready_row.holds = roundi(play.hopper_holds())
	ready_row.lucky_next = play.lucky.asked and play.lucky.in_hand
	ready_row.show_ready(play.ready, delta)
	shop.show_play(play)
	var bottom := whole.y - maxf(Style.insets(get_viewport()).y, 6.0) - 4.0
	shop.size = Vector2(wide, 0)
	shop.position = Vector2(left, minf(stage.on_screen(stage.lip_foot).y + 6.0, bottom - shop.size.y) + 460.0 * gone)
	_hint.size = Vector2(410, 0)
	_hint.position = Vector2((whole.x - 410.0) / 2.0, whole.y * 0.355)
	_finger.position = Vector2(whole.x / 2.0, whole.y * 0.30 + sin(_clock * 4.0) * 9.0)
	_finger.queue_redraw()
	_snap.position = Vector2(whole.x - _snap.size.x - 18.0, machine_top() + 64.0)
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
	party.full = play.doubled / Config.DOUBLED_FOR if play.doubled > 0.0 else 0.0 if going else play.charge / play.party_takes()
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


## A small print, still a bit damp.
class Snap:
	extends Button
	const STAYS := 14.0
	var _picture := TextureRect.new()
	var _words := Style.label("", Style.heavy, 19)
	var _age := 99.0

	func _init() -> void:
		visible = false
		focus_mode = Control.FOCUS_NONE
		size = Vector2(126, 164)
		pivot_offset = size / 2.0
		accessibility_name = "Look at the picture"
		for state: String in ["normal", "hover", "pressed"]:
			add_theme_stylebox_override(state, Style.sheet(Style.WHITE, 8, 6, true))
		_picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		_picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		_picture.clip_contents = true
		_picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_picture.position = Vector2(8, 8)
		_picture.size = Vector2(110, 120)
		_words.position = Vector2(0, 131)
		_words.size = Vector2(126, 26)
		_words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		add_child(_picture)
		add_child(_words)

	func show_picture(picture: Texture2D, coins: int) -> void:
		_picture.texture = picture
		_words.text = "%d at once" % coins
		_age = 0.0
		visible = true

	func put_away() -> void:
		_age = maxf(_age, STAYS)

	func _process(delta: float) -> void:
		if not visible:
			return
		_age += delta
		var left := smoothstep(STAYS + 0.4, STAYS, _age)
		visible = left > 0.0
		# It comes out of the slot blank, and the picture comes up.
		_picture.modulate = Color(1, 1, 1, smoothstep(0.2, 1.2, _age))
		scale = Vector2.ONE * smoothstep(0.0, 0.22, _age) * (0.7 + 0.3 * left)
		rotation = 0.07 + sin(_age * 2.0) * 0.02
		modulate.a = left
