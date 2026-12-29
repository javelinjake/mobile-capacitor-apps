class_name Haptics
extends RefCounted
## Every buzz goes through here, so the setting always works.

var settings: Settings
var _busy_until := 0


func _init(new_settings: Settings) -> void:
	settings = new_settings


## How long in milliseconds, how strong from 0 to 1. A small buzz never cuts a big one short.
func buzz(long: int, strong: float) -> void:
	var now := Time.get_ticks_msec()
	if not settings.vibration or (now < _busy_until and long < 40):
		return
	_busy_until = now + long
	Input.vibrate_handheld(long, strong)


func drop() -> void:
	buzz(12, 0.35)


func win() -> void:
	buzz(8, 0.25)


func buy() -> void:
	buzz(28, 0.6)


func big_fall() -> void:
	buzz(90, 0.8)


func pull() -> void:
	buzz(160, 0.45)


func spill() -> void:
	buzz(1800, 1.0)
