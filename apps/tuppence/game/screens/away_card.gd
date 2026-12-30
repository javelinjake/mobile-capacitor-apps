class_name AwayCard
extends Sheet
## Dad minded it while you were out, and here's what he took.

signal taken(pence: float)

var _story := Style.label("", Style.plain, 25, Style.INK, true)
var _amount := Style.label("", Style.bungee, 58, Style.RASPBERRY)
var _limit := Style.label("Four hours is his limit. His back.", Style.plain, 21, Style.QUIET, true)
var _pence := 0.0


func _init() -> void:
	super()
	stack.add_child(Style.gap(2))
	stack.add_child(Style.label("DAD MINDED IT", Style.bungee, 38))
	stack.add_child(_story)
	_amount.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stack.add_child(_amount)
	stack.add_child(_limit)
	var take := Style.button("TAKE IT")
	take.pressed.connect(func() -> void:
		if is_up():
			leave()
			taken.emit(_pence)
	)
	stack.add_child(take)
	stack.add_child(Style.gap(4))


func show_pay(play: Play, pence: float, gone: float) -> void:
	_pence = pence
	var coins := maxi(roundi(pence / play.coin_worth()), 1)
	_story.text = "He dropped %s coins while you were out. %s" % [Money.commas(coins), Away.line(play.times_away)]
	_amount.text = Money.say(pence)
	_amount.add_theme_color_override("font_color", Style.accent)
	_limit.visible = gone >= Config.AWAY_MOST
	rise()
