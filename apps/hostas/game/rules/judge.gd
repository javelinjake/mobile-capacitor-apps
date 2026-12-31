class_name Judge
## What you get at each show. There are three: the village show, the open garden and the big one.

enum Rank { THANKS, COMMENDED, THIRD, SECOND, FIRST }

const LEAST: Array[float] = [0.0, 0.40, 0.65, 0.82, 0.93]
## At the open garden it's a pound a head, and this is everybody.
const VILLAGE := 64
## A bed you've finished with loses this much a night with nobody watching it, up to the big show.
const LEFT_ALONE := 0.015


static func rank(leaves: float) -> Rank:
	for i in range(LEAST.size() - 1, -1, -1):
		if leaves >= LEAST[i]:
			return i as Rank
	return Rank.THANKS


## Your best three, as [bed, plant, how much is left], best first. The village show is only this bed. The big
## show takes them from any bed.
static func best_three(summer: Summer) -> Array[Array]:
	var all: Array[Array] = []
	for i in summer.leaf.size():
		all.append([summer.bed(), i, summer.leaf[i]])
	if Beds.ALL[summer.bed()].ends == &"big":
		for bed in summer.beds_behind.size():
			var nights: int = summer.night - Beds.ALL[bed].from - 9
			for i in summer.beds_behind[bed].size():
				all.append([bed, i, maxf(0.0, summer.beds_behind[bed][i] * (1.0 - LEFT_ALONE * nights))])
	all.sort_custom(func(a: Array, b: Array) -> bool: return a[2] > b[2] or a[2] == b[2] and a[0] * 10 + a[1] < b[0] * 10 + b[1])
	return all.slice(0, 3)


static func leaves(best: Array[Array]) -> float:
	return best.reduce(func(sum: float, one: Array) -> float: return sum + one[2], 0.0) / best.size()


static func whole_bed(summer: Summer) -> float:
	return summer.leaf.reduce(func(sum: float, left: float) -> float: return sum + left, 0.0) / summer.leaf.size()


## How many come to see the garden. A few always do, for the tea.
static func heads(left: float) -> int:
	return maxi(3, roundi(VILLAGE * pow(left, 1.2)))


## How it went, whichever show it is.
static func result(summer: Summer) -> Rank:
	if Beds.ALL[summer.bed()].ends == &"open":
		return rank(whole_bed(summer) + 0.05)
	return rank(leaves(best_three(summer)))
