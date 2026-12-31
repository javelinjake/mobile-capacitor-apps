extends Node
## Sends pretend gardeners through whole summers and prints how they got on. From this folder's parent:
## godot --headless --path . robot/summers.tscn -- many=40 who=good,beginner
## `from=11` starts at another bed, and `gone=200` says how many are over there already. `to=10` stops after that night. `part=1/4` does
## a quarter of the summers, to run four side by side. `nights` also prints how much is left each morning.

var _many := 40
var _who: PackedStringArray = ["good", "beginner", "tap", "fling", "things", "nothing"]
var _from := 1
var _to := Beds.NIGHTS
var _part := [0, 1]
var _nights := false
var _gone := 0


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		var value := word.get_slice("=", 1)
		match word.get_slice("=", 0):
			"many": _many = int(value)
			"who": _who = value.split(",")
			"from": _from = int(value)
			"to": _to = int(value)
			"part": _part = [int(value.get_slice("/", 0)) - 1, int(value.get_slice("/", 1))]
			"nights": _nights = true
			"gone": _gone = int(value)
	for kind in _who:
		_send(kind)
	get_tree().quit()


func _send(kind: String) -> void:
	var ranks: Array[Array] = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]
	var left: Dictionary[int, Array] = {}
	var gone := 0
	var heads := 0
	var summers := 0
	for luck in _many:
		if luck % _part[1] != _part[0]:
			continue
		summers += 1
		var summer := Summer.new(luck + 1)
		while summer.night < _from:
			summer.night += 10
			summer.beds_behind.append([])
			summer._new_bed()
			summer.gone = _gone
		var gardener := Gardener.new(kind, luck + 1)
		while summer.phase != Summer.Phase.OVER:
			while summer.phase != Summer.Phase.SHOW:
				gardener.evening(summer)
				gardener.night(summer, summer.lights_out())
				var worth: float = summer.leaf.reduce(func(sum: float, one: float) -> float: return sum + one, 0.0) / summer.leaf.size()
				left.get_or_add(summer.night, []).append(worth)
				summer.dawn()
			ranks[summer.bed()][4 - Judge.result(summer)] += 1
			if summer.bed() == 1:
				heads += Judge.heads(Judge.whole_bed(summer))
			summer.move_on()
			if summer.night > _to:
				break
		gone += summer.gone
	for bed in range(Beds.of(_from), Beds.of(_to) + 1):
		print("%-9s %-17s %s" % [kind, Beds.ALL[bed].name, " ".join(ranks[bed].map(func(one: int) -> String: return "%3d" % one))])
	print("%-9s %d gone over the fence, %d heads" % [kind, gone / summers, heads / summers])
	if _nights:
		print("%-9s %s" % [kind, " ".join(left.keys().map(func(night: int) -> String:
			return "%d:%d" % [night, roundi(left[night].reduce(func(sum: float, one: float) -> float: return sum + one, 0.0) / left[night].size() * 100.0)]
		))])
