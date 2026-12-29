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


func bang() -> void:
	buzz(60, 1.0)


func pull() -> void:
	buzz(160, 0.45)


## Everything coming out, for as long as it takes.
func spill(seconds: float) -> void:
	buzz(int(seconds * 700.0), 1.0)
