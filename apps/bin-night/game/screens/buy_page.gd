class_name BuyPage
extends Page
## The one time it mentions money.

var _said: Label
var _buy: Button


func _ready() -> void:
	shade(0.25)
	var stack := sheet(10)
	Ui.label(stack, "There’s a whole street", 24, Ui.WHITE, Ui.title)
	Ui.para(stack, "Fifteen more gardens, fifteen more shoes, and a man who’s bought a second light.", 18, Ui.WHITE)
	Ui.para(stack, "Numbers 2, 4 and 6 stay yours. No adverts, ever.", 17)
	_said = Ui.para(stack, "", 17, Ui.OI)
	_said.visible = false
	_buy = Ui.button(stack, "%s, once" % Shop.PRICE, _go)
	Ui.button(stack, "Not tonight", main.show_street, false)
	if main.shop.pretend:
		Ui.para(stack, "This is a test build. It’s a pretend shop, and nobody’s charged.", 15)
	slide_up(stack.get_parent())


func _go() -> void:
	_buy.disabled = true
	_buy.text = "Asking the shop"
	main.shop.buy()


## What the shop said, if it wasn't yes.
func answered(what: Shop.Answer) -> void:
	_buy.disabled = false
	_buy.text = "%s, once" % Shop.PRICE
	var line: String = {
		Shop.Answer.NO_SIGNAL: "Couldn’t get through to the shop. You’ve not been charged.",
		Shop.Answer.WAITING: "The shop’s waiting for somebody to say yes. It’ll open by itself when they do.",
	}.get(what, "")
	_said.text = line
	_said.visible = line != ""


func back() -> bool:
	main.show_street()
	return true


func soil() -> float:
	return 0.48
