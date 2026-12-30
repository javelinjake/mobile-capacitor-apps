class_name EndCard
extends Sheet
## "You've broken it": slides up once everything has poured out, and points at the machine next door.

signal onward_asked
## Mend this one and carry on with it, for the prizes.
signal stay_asked

## What was at the bottom of each machine.
const ALSO: Array[String] = ["one flip-flop", "a tram ticket from 1974", "a snorkel", "a left moon boot", "", "somebody’s wig"]

var _broke := Style.label("", Style.plain, 25, Style.INK, true)
var _next := Style.label("", Style.heavy, 25, Style.INK, true)
var _onward := Style.button("GO NEXT DOOR")
var _stay := Style.link("")
var _report := Style.label("", Style.plain, 18, Style.QUIET, true)


func _init() -> void:
	super()
	stack.add_child(Style.gap(2))
	stack.add_child(Style.label("YOU’VE BROKEN IT", Style.bungee, 38))
	stack.add_child(_broke)
	stack.add_child(_next)
	_onward.pressed.connect(func() -> void: onward_asked.emit())
	stack.add_child(_onward)
	_stay.pressed.connect(func() -> void: stay_asked.emit())
	_stay.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	stack.add_child(_stay)
	stack.add_child(_report)


## `report` is how well the phone kept up, for playtests.
func show_play(play: Play, swept: float, report: String) -> void:
	if play.is_finished():
		return
	_broke.text = "%s You’ve swept up %s and %s." % [play.about().broke, Money.say(swept), ALSO[play.machine]]
	var is_new := play.machine < Play.LAST and play.is_new_next_door()
	_next.text = "There’s a bigger one next door: %s." % Machines.ALL[play.machine + 1].name if is_new else "Keith will have it mended by the morning."
	_onward.text = "GO NEXT DOOR" if is_new else "BACK TO THE ARCADE"
	var missing := play.missing_here().size()
	_stay.visible = missing > 0
	_stay.text = "Mend it and find the last prize" if missing == 1 else "Mend it and find the other %d prizes" % missing
	_report.text = "%s on this one. %s dropped so far, %d won, %d at once at best.\n%s" % [say_time(play.seconds_here), "1 coin" if play.dropped == 1 else "%d coins" % play.dropped, play.won, play.most_at_once, report]
	rise()


@warning_ignore("integer_division")
static func say_time(seconds: float) -> String:
	var minutes := int(seconds) / 60
	if minutes < 60:
		return "%d min %d s" % [minutes, int(seconds) % 60]
	return "%d h %d min" % [minutes / 60, minutes % 60]
