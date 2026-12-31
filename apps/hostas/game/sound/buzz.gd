class_name Buzz
## Every buzz goes through here, so one switch turns them all off. A little one never cuts a big one short.

static var on := true

static var _until := 0
static var _strength := 0.0


static func go(milliseconds: int, strength: float) -> void:
	var now := Time.get_ticks_msec()
	if not on or now < _until and strength < _strength:
		return
	_until = now + milliseconds
	_strength = strength
	Input.vibrate_handheld(milliseconds, strength)


static func little() -> void:
	go(14, 0.35)


static func pluck() -> void:
	go(26, 0.6)


static func fling() -> void:
	go(34, 0.8)


static func smash() -> void:
	go(180, 1.0)


static func no() -> void:
	go(45, 0.45)
