class_name Prizes
## The 30 prizes, five for each machine, in the order of the machines. A prize's number is its place in the
## whole list. The names, colours, jokes and what each one does are in prizes.json, which the art scripts
## read too.

const PATH := "res://rules/prizes.json"
const EACH := 5

static var _families: Array = []


static func families() -> Array:
	if _families.is_empty():
		_families = JSON.parse_string(FileAccess.get_file_as_string(PATH))
	return _families


static func how_many() -> int:
	return Machines.ALL.size() * EACH


## The number of prize `place` on machine `machine`.
static func number(machine: int, place: int) -> int:
	return machine * EACH + place


@warning_ignore("integer_division")
static func machine_of(prize: int) -> int:
	return prize / EACH


static func find(prize: int) -> Dictionary:
	return families()[machine_of(prize)].prizes[prize % EACH]


## duck, rock, parrot, alien, dog or ghost.
static func kind_of(prize: int) -> String:
	return families()[machine_of(prize)].kind


static func picture(prize: int) -> Texture2D:
	return load("res://art/prizes/%s_%d.png" % [kind_of(prize), prize % EACH])


## What this machine's prizes are called, for a sentence.
static func a_kind(machine: int) -> String:
	return ["a duck", "a stick of rock", "a parrot", "an alien", "a china dog", "a ghost"][machine]
