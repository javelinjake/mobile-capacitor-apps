class_name Money
## Says an amount of pence the way a person would write it.


## 14p, £3.20, £1,234.50, and whole pounds from £10,000 up.
static func say(pence: float) -> String:
	var whole := roundi(pence)
	if whole < 100:
		return "%dp" % whole
	@warning_ignore("integer_division")
	var pounds := whole / 100
	if whole >= 1000000:
		return "£" + _commas(pounds)
	return "£%s.%02d" % [_commas(pounds), whole % 100]


static func _commas(number: int) -> String:
	var left := str(number)
	var out := ""
	while left.length() > 3:
		out = "," + left.right(3) + out
		left = left.left(-3)
	return left + out
