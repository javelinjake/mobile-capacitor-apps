class_name Shop
extends RefCounted
## The one thing there is to buy. A shop is asked, and says what happened later with `answered`. This one's
## pretend: it's for test builds, and takes nobody's money. The real one, for each phone's own shop, has the
## same three functions.

signal answered(what: Answer)

enum Answer { BOUGHT, CANCELLED, NO_SIGNAL, WAITING, FOUND, NOTHING_FOUND, REFUNDED }

const PRICE := "£3.99"

## What the pretend shop will say next: "yes", "no", "no signal" or "waiting".
var mood := "yes"
## What the pretend shop has on its books, whatever the phone thinks.
var paid := false
var pretend := true


func buy() -> void:
	match mood:
		"yes":
			paid = true
			answered.emit(Answer.BOUGHT)
		"no":
			answered.emit(Answer.CANCELLED)
		"waiting":
			answered.emit(Answer.WAITING)
		_:
			answered.emit(Answer.NO_SIGNAL)


## For a new phone, or after deleting it.
func restore() -> void:
	if mood == "no signal":
		answered.emit(Answer.NO_SIGNAL)
	else:
		answered.emit(Answer.FOUND if paid else Answer.NOTHING_FOUND)


## Asked quietly each time it opens. Somebody who's had their money back doesn't keep the garden, but nobody
## loses it for being out of signal.
func check() -> void:
	if mood != "no signal" and not paid:
		answered.emit(Answer.REFUNDED)


## What a game should do with an answer. True if anything changed.
static func settle(game: Game, answer: Answer) -> bool:
	var before := game.bought
	if answer in [Answer.BOUGHT, Answer.FOUND]:
		game.bought = true
	elif answer == Answer.REFUNDED:
		game.bought = false
	return game.bought != before
