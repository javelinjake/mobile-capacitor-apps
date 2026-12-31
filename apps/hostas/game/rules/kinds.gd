class_name Kinds
## Everybody who comes in the night.
##
## `speed` is how far they crawl in a second and `bite` how much of a plant they eat in one. `big` is their
## size next to a real slug, `from` the first night they turn up, and `share` how common they are after that.
## `throws` is how many throws picking one up uses, and `far` how much of your flick you get.

const ALL: Dictionary[StringName, Dictionary] = {
	&"grey": {"speed": 0.42, "bite": 0.0088, "big": 0.8, "from": 1, "share": 10, "throws": 1.0, "far": 1.0},
	&"black": {"speed": 0.27, "bite": 0.0165, "big": 1.35, "from": 3, "share": 4, "throws": 1.0, "far": 1.0},
	&"leopard": {"speed": 0.5, "bite": 0.0, "big": 1.5, "from": 4, "share": 0, "throws": 1.0, "far": 1.0},
	&"snail": {"speed": 0.24, "bite": 0.0125, "big": 1.1, "from": 5, "share": 4, "throws": 1.0, "far": 1.0},
	&"baby": {"speed": 0.5, "bite": 0.0036, "big": 0.5, "from": 7, "share": 5, "throws": 1.0, "far": 1.0},
	&"digger": {"speed": 0.3, "bite": 0.0105, "big": 0.95, "from": 13, "share": 3, "throws": 1.0, "far": 1.0},
	&"orange": {"speed": 0.3, "bite": 0.026, "big": 1.9, "from": 23, "share": 2, "throws": 2.0, "far": 0.5},
}


## Everybody who might come on this night, each as many times as they're common.
static func bag(night: int) -> Array[StringName]:
	var found: Array[StringName] = []
	for kind in ALL:
		if night >= ALL[kind].from:
			for i: int in ALL[kind].share:
				found.append(kind)
	return found


## Whoever's new tonight, or "" if nobody is.
static func new_on(night: int) -> StringName:
	for kind in ALL:
		if ALL[kind].from == night and night > 1:
			return kind
	return &""
