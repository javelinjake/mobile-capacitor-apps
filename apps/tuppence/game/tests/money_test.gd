extends Check
## How amounts of money are written.


func test_small_change_is_in_pence_and_the_rest_in_pounds() -> void:
	# 1. Set up: amounts either side of each change in style.
	var amounts := {0.0: "0p", 14.0: "14p", 99.4: "99p", 100.0: "£1.00", 1428.0: "£14.28", 123456.0: "£1,234.56", 999999.0: "£9,999.99", 1000000.0: "£10,000", 200000000.0: "£2,000,000"}
	for pence: float in amounts:
		# 2. Do one thing: say it.
		var said := Money.say(pence)
		# 3. Check.
		same(said, amounts[pence], "%s pence" % pence)


func test_a_price_never_rounds_away_to_nothing() -> void:
	# 1. Set up: every upgrade there is.
	for upgrade in Upgrades.ALL:
		# 2. Do one thing: ask its price at the playtest's pace.
		var price := Upgrades.price(upgrade)
		# 3. Check: it costs something, and no more than the real game asks.
		yes(price > 0 and price <= int(upgrade.cost * 1.1), "%s costs %d" % [upgrade.name, price])
