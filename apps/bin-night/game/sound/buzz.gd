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


## A light's making its mind up. Faster and harder the nearer it gets.
static func nearly(feel: float) -> void:
	go(16, 0.25 + 0.55 * feel)


static func light() -> void:
	go(90, 0.9)


static func lid() -> void:
	go(70, 0.8)


static func bone() -> void:
	go(26, 0.6)


static func bark() -> void:
	go(60, 0.9)


static func land() -> void:
	go(12, 0.3)


static func oi() -> void:
	go(260, 1.0)
