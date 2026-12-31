class_name BuyPage
extends Page
## The one time it mentions money.

var _said: Label
var _buy: Button


func _ready() -> void:
	shade()
	var stack := sheet(12)
	Ui.label(stack, "That was only May", 32, Ui.WHITE, Ui.title)
	Ui.para(stack, "Twenty more nights, two more beds and the big show in August. The one with the marquee.", 18, Ui.WHITE)
	Ui.para(stack, "The first ten nights are yours to play as often as you like. No adverts.")
	_said = Ui.para(stack, "", 17, Ui.BAD)
	_said.visible = false
	_buy = Ui.button(stack, "%s, once" % Shop.PRICE, _go)
	Ui.button(stack, "Play May again", main.start_again, false)
	if main.shop.pretend:
		Ui.para(stack, "This is a test build. It's a pretend shop, and nobody's charged.", 15)


func _go() -> void:
	_buy.disabled = true
	_buy.text = "Asking the shop"
	main.shop.buy()


## What the shop said, if it wasn't yes.
func answered(what: Shop.Answer) -> void:
	_buy.disabled = false
	_buy.text = "%s, once" % Shop.PRICE
	var line: String = {
		Shop.Answer.NO_SIGNAL: "Couldn't get through to the shop. You've not been charged.",
		Shop.Answer.WAITING: "The shop's waiting for somebody to say yes. It'll open by itself when they do.",
	}.get(what, "")
	_said.text = line
	_said.visible = line != ""


func back() -> bool:
	main.show_title()
	return true
