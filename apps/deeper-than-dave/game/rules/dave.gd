class_name Dave
extends RefCounted
## Dave next door. He's always a bit deeper, except when he isn't. He only ever goes down, at his own pace, and he
## keeps an eye on how you're doing.

var deep := Config.DAVE_AHEAD
var digger := false
## How far he got while you were out, for him to tell you about.
var did := 0.0
var met := {}


## Where he means to be when you've got this far. You pass each other a few times before he hires the digger.
static func meant(yours: float, has_digger: bool) -> float:
	if yours < 3.0:
		return yours + Config.DAVE_AHEAD
	if not has_digger:
		return yours + 1.7 * cos((yours - 3.0) * 0.36) + 0.6 * sin(yours * 0.13)
	var swing := sin(yours * 0.045) * 0.55 + sin(yours * 0.017 + 1.0) * 0.45
	return yours + 3.0 + yours * Config.DAVE_NEAR * 0.5 * swing


## While you're digging. He's in no hurry.
func dig(yours: float, delta: float) -> void:
	var to := meant(yours, digger)
	if to > deep:
		deep = minf(to, deep + delta * (0.02 + (to - deep) * 0.05))


## While you're away he does up to so many metres a day, then has his tea.
func away(yours: float, seconds: int) -> void:
	did = 0.0
	if seconds < 600:
		return
	var most := Config.DAVE_AWAY_A_DAY * minf(seconds / 28800.0, 1.0)
	var to := minf(deep + most, maxf(yours + 3.4, yours * (1.0 + Config.DAVE_NEAR)))
	if to > deep:
		did = to - deep
		deep = to


## One morning there's a digger next door. True if it's news.
func hire(yours: float) -> bool:
	if digger or yours < Config.DIGGER_AT:
		return false
	digger = true
	deep = maxf(deep, yours + 4.0)
	return true


func ahead(yours: float) -> float:
	return deep - yours


func to_save() -> Dictionary:
	return {"deep": deep, "digger": digger, "met": met.duplicate()}


static func from_save(kept: Dictionary) -> Dave:
	var made := Dave.new()
	made.deep = kept.get("deep", Config.DAVE_AHEAD)
	made.digger = kept.get("digger", false)
	made.met = kept.get("met", {})
	return made
