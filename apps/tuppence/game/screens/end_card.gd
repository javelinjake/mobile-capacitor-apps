class_name EndCard
extends Sheet
## "You've broken it": slides up once everything has poured out, and points at the machine next door.

signal onward_asked

## What was at the bottom of each machine.
const ALSO: Array[String] = ["one flip-flop", "a tram ticket from 1974", "a snorkel", "a left moon boot"]

var _broke := Style.label("", Style.plain, 25, Style.INK, true)
var _next := Style.label("", Style.heavy, 25, Style.INK, true)
var _report := Style.label("", Style.plain, 18, Style.QUIET, true)


func _init() -> void:
	super()
	stack.add_child(Style.gap(2))
	stack.add_child(Style.label("YOU’VE BROKEN IT", Style.bungee, 38))
	stack.add_child(_broke)
	stack.add_child(_next)
	var onward := Style.button("GO NEXT DOOR")
	onward.pressed.connect(func() -> void: onward_asked.emit())
	stack.add_child(onward)
	stack.add_child(_report)


## `report` is how well the phone kept up, for playtests.
func show_play(play: Play, swept: float, report: String) -> void:
	if play.is_finished():
		return
	_broke.text = "%s You’ve swept up %s and %s." % [play.about().broke, Money.say(swept), ALSO[play.machine]]
	_next.text = "There’s a bigger one next door: %s." % Machines.ALL[play.machine + 1].name
	_report.text = "%s on this one. %s dropped so far, %d won, %d at once at best.\n%s" % [say_time(play.seconds_here), "1 coin" if play.dropped == 1 else "%d coins" % play.dropped, play.won, play.most_at_once, report]
	rise()


@warning_ignore("integer_division")
static func say_time(seconds: float) -> String:
	var minutes := int(seconds) / 60
	if minutes < 60:
		return "%d min %d s" % [minutes, int(seconds) % 60]
	return "%d h %d min" % [minutes / 60, minutes % 60]
