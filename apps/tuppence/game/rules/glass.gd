class_name Glass
extends RefCounted
## Banging the glass. A bang shoves the pile along; too many in a row and the alarm goes and the machine
## won't play for a bit. It never costs any money.

## 0 is calm. At 1 the alarm goes.
var temper := 0.0
## Seconds left of the sulk.
var sulking := 0.0


## Says whether it has just got over a sulk.
func tick(delta: float) -> bool:
	temper = maxf(temper - Config.CALMS * delta, 0.0)
	if sulking <= 0.0:
		return false
	sulking = maxf(sulking - delta, 0.0)
	return sulking <= 0.0


enum Got { NOTHING, SHOVE, ALARM }


## `costs` is how much it minds, against the usual.
func bang(costs := 1.0) -> Got:
	if sulking > 0.0:
		return Got.NOTHING
	temper += Config.BANG * costs
	if temper < 1.0:
		return Got.SHOVE
	temper = 0.0
	sulking = Config.SULKS_FOR
	return Got.ALARM
