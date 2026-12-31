class_name Game
extends RefCounted
## Everything that's kept: this summer, how you've done in all of them, who you've met, and whether you've
## bought the rest. `Shelf` puts it on the phone and gets it back.

const VERSION := 1

## Null before you've started one.
var summer: Summer
## The best you've had from each show, or -1 if you haven't been.
var best: Array[int] = [-1, -1, -1]
var most_heads := 0
var met: Array[StringName] = []
## Bought the other twenty nights.
var bought := false
## It comes up once, after the first show, and never again by itself.
var asked := false


func start_again(luck: int) -> void:
	summer = Summer.new(luck)


func meet(kind: StringName) -> void:
	if kind not in met:
		met.append(kind)


## Whether there's a summer to carry on with.
func under_way() -> bool:
	return summer and summer.phase != Summer.Phase.OVER and (summer.night > 1 or summer.out or summer.phase != Summer.Phase.EVENING)


## May's yours. The rest has to be bought.
func can_go_on() -> bool:
	return bought or not summer or summer.night < 10


## Writes down how a show went. True if it's the best you've done.
func went(bed: int, rank: int) -> bool:
	var better := rank > best[bed]
	best[bed] = maxi(best[bed], rank)
	return better


func to_save() -> Dictionary:
	return {
		"version": VERSION, "summer": summer.to_save() if summer else {}, "best": best.duplicate(), "most_heads": most_heads,
		"met": met.map(func(kind: StringName) -> String: return String(kind)), "bought": bought, "asked": asked,
	}


static func from_save(kept: Dictionary) -> Game:
	var made := Game.new()
	var summer_before := Kept.book(kept, "summer")
	if summer_before:
		made.summer = Summer.from_save(summer_before)
	var ranks := Kept.list(kept, "best")
	for i in mini(ranks.size(), 3):
		if ranks[i] is float or ranks[i] is int:
			made.best[i] = clampi(int(ranks[i]), -1, Judge.Rank.FIRST)
	made.most_heads = maxi(0, int(Kept.number(kept, "most_heads")))
	for kind: Variant in Kept.list(kept, "met"):
		if kind is String and StringName(kind) in Kinds.ALL or kind is String and kind == "hedgehog":
			made.meet(StringName(kind))
	made.bought = Kept.yes(kept, "bought")
	made.asked = Kept.yes(kept, "asked")
	return made
