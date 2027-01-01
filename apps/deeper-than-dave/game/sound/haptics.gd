class_name Haptics
extends RefCounted
## Every buzz goes through here, so the switch always works.

var settings: Settings
var _busy_until := 0


func _init(from: Settings) -> void:
	settings = from


## How long in milliseconds, how strong from 0 to 1. A small buzz never cuts a big one short.
func buzz(long: int, strong: float) -> void:
	var now := Time.get_ticks_msec()
	if not settings.on.buzz or (now < _busy_until and long < 40):
		return
	_busy_until = now + long
	Input.vibrate_handheld(long, strong)


## Harder ground and bigger tools buzz more, and a piece coming out more than a hit.
func dig(kind: int, look: int, gone: bool) -> void:
	var strong := 0.10 + 0.025 * look + (Config.TOUGH[kind] - 0.8) * 0.4
	buzz(16 if gone else 8, clampf(strong + (0.18 if gone else 0.0), 0.1, 0.65))


func loose() -> void:
	buzz(45, 0.7)


func tap() -> void:
	buzz(8, 0.25)


func land(drop: float) -> void:
	buzz(roundi(clampf(18.0 + drop * 12.0, 18.0, 90.0)), clampf(0.3 + drop * 0.12, 0.3, 1.0))


func through() -> void:
	buzz(220, 0.9)


func buy() -> void:
	buzz(28, 0.6)
