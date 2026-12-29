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


func test_every_machine_gets_dearer_as_it_goes() -> void:
	# 1. Set up: the five machines.
	for machine in Machines.ALL:
		# 2. Do one thing: read its prices in order.
		var costs: Array = machine.upgrades.map(func(upgrade: Dictionary) -> int: return upgrade.cost)
		var in_order := costs.duplicate()
		in_order.sort()
		# 3. Check: twelve of them, none free, each more than the last.
		same(costs.size(), 12, "%s sells" % machine.name)
		same(costs, in_order, "%s's prices" % machine.name)
		yes(costs[0] > 0, "%s's first costs something" % machine.name)
