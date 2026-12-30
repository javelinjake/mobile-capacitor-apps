class_name Fifty
extends RefCounted
## Today's fifty: fifty coins, once a day, on the same machine set up the same way for everybody, against
## your own best on it. Nothing's lost by missing a day and nothing counts the days in a row.

const COINS := 50
## What's on the machine. The same whatever you own, so today's go can be measured against last week's.
const FITTED: Array[StringName] = [&"guards"]

## The last day you had a go, as 2026-12-30, and what you got.
var day := ""
var score := 0
## The best there's been on each machine, by its number. They aren't all as generous.
var bests := {}


## The game it's played as: fifty coins, and then there aren't any more.
class Go:
	extends Play

	func _init(today: String) -> void:
		var random := RandomNumberGenerator.new()
		random.seed = hash(today)
		super(random)
		start_machine(Fifty.machine_for(today))
		owned.assign(FITTED)
		ready = COINS

	func hopper_holds() -> float:
		return COINS

	func tick(delta: float) -> Array[StringName]:
		var had := ready
		var happened := super(delta)
		ready = had
		return happened

	## Everything's measured in plain coins, so one machine's as good as another.
	func score() -> int:
		return roundi(money / float(about().coin))


## Which machine it's on. It goes round the five in turn, whichever ones you've got to.
static func machine_for(on: String) -> int:
	@warning_ignore("integer_division")
	return posmod(int(Time.get_unix_time_from_datetime_string(on)) / 86400, Play.LAST + 1)


static func today() -> String:
	return Time.get_date_string_from_system()


func is_done(on: String) -> bool:
	return day == on


func best(machine: int) -> int:
	return int(bests.get(machine, 0))


## Writes down today's go.
func finish(on: String, got: int) -> void:
	day = on
	score = got
	var machine := machine_for(on)
	bests[machine] = maxi(best(machine), got)


func to_save() -> Dictionary:
	return {"day": day, "score": score, "bests": bests.duplicate()}


func from_save(kept: Variant) -> void:
	if kept is not Dictionary:
		return
	day = kept.day if kept.get("day") is String else ""
	score = int(SaveGame.number(kept, "score"))
	if kept.get("bests") is Dictionary:
		for machine in Play.LAST + 1:
			# Written out as words, and read back as whichever it was.
			var got := int(maxf(SaveGame.number(kept.bests, str(machine)), float(kept.bests.get(machine, 0))))
			if got > 0:
				bests[machine] = got
