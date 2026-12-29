class_name Thumb
extends RefCounted
## A pretend player. It taps about as often as a person does, uses the party piece when it notices it, shoos
## most gulls, takes most dares on and bangs the glass now and then.

## Seconds between taps, at least. A person isn't a metronome, so each wait is up to half as long again.
var every := 1.2
## Leaves everything but the coins alone.
var only_coins := false

var _table: Table
var _random: RandomNumberGenerator
var _next_drop := 0.0
var _next_look := 0.0
var _next_bang := 20.0


func _init(table: Table, random: RandomNumberGenerator) -> void:
	_table = table
	_random = random


func play() -> void:
	var now := _table.play.seconds
	var dares := _table.extras.dares
	var hands_off := dares.state == Dares.State.RUNNING and dares.kind == Dares.Kind.HANDS_OFF
	if now >= _next_drop and not hands_off:
		_next_drop = now + every * _random.randf_range(1.0, 1.5)
		var x := _random.randf_range(-Tuning.DROP_REACH, Tuning.DROP_REACH)
		if dares.state == Dares.State.RUNNING and dares.kind == Dares.Kind.SIDE:
			x = absf(x) * dares.side
		_table.drop_at(x)
	if only_coins or now < _next_look:
		return
	# It looks up from the coins every four seconds or so.
	_next_look = now + _random.randf_range(3.0, 5.0)
	_table.extras.start_party()
	if _random.randf() < 0.75:
		_table.extras.shoo()
	if _random.randf() < 0.4:
		dares.accept()
	if now > _next_bang and _table.play.owned.size() >= Hud.FIST_AT:
		_next_bang = now + _random.randf_range(25.0, 60.0)
		_table.extras.bang()
