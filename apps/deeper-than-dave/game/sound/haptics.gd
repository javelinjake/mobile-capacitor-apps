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


## Harder ground, harder buzz.
func dig(kind: int) -> void:
	buzz(12, clampf(0.22 + (Config.TOUGH[kind] - 0.8) * 0.7, 0.2, 0.6))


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
