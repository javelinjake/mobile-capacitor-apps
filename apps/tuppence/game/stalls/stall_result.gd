class_name StallResult
extends Sheet
## How you got on, and which way now.

signal done
signal again

var _title := Style.label("", Style.bungee, 42)
var _line := Style.label("", Style.plain, 25, Style.INK, true)
var _prize := Style.label("", Style.heavy, 26, Style.INK, true)
var _on := Style.button("")
var _again := Style.link("Have another go")


func _init() -> void:
	super()
	_on.pressed.connect(done.emit)
	_again.pressed.connect(again.emit)
	_again.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	for part: Control in [Style.gap(2), _title, _line, _prize, _on, _again]:
		stack.add_child(part)


func show_go(about: Dictionary, score: int, best: int, prize: float, machine: int) -> void:
	_title.text = "%d %s" % [score, String(about.one if score == 1 else about.many).to_upper()]
	_line.text = _verdict(about, score, best)
	_prize.visible = prize > 0.0
	_prize.text = "The man’s given you %s to start you off next door." % Money.say(prize)
	_on.text = String(Machines.ALL[machine].name).to_upper() if Route.next_door else "BACK TO THE ARCADE"
	# On the way next door it's one go each. In your own arcade you can stand there all day.
	_again.visible = not Route.next_door
	rise()


## Tomorrow, then.
func once_only() -> void:
	_again.visible = false


static func _verdict(about: Dictionary, score: int, best: int) -> String:
	if score == 0:
		return "Never mind. The man says it’s the wind."
	if best == 0:
		return about.first
	if score > best:
		return "Your best yet. It was %d." % best
	if score == best:
		return "Same as your best, exactly. Spooky."
	return "Your best is %d." % best
