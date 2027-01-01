class_name Layers
## Which kind of ground is at what depth. The first 500 m is written down; below that it's made up from the same
## kinds, in new colours, and never runs out. ground/layers.gdshaderinc draws the same joins.

enum Kind { TOPSOIL, CLAY, SAND, CHALK, REDSTONE, BLUECLAY, SLATE, MARL, BROWNCLAY, COAL, SALT, MARBLE, CRYSTAL, WARMROCK }

const NAMES: Array[String] = ["topsoil", "clay", "sand", "chalk", "red sandstone", "blue clay", "slate", "purple marl", "brown clay", "coal", "salt", "marble", "crystal", "warm rock"]

## Where each starts, in metres down.
const FIRST: Array = [
	[0.0, Kind.TOPSOIL], [1.1, Kind.CLAY], [4.2, Kind.SAND], [7.6, Kind.CHALK], [12.4, Kind.REDSTONE],
	[17.0, Kind.BLUECLAY], [21.8, Kind.SLATE], [26.6, Kind.MARL], [31.5, Kind.BROWNCLAY], [44.0, Kind.SAND],
	[49.0, Kind.COAL], [57.0, Kind.SLATE], [66.0, Kind.REDSTONE], [74.0, Kind.COAL], [84.0, Kind.BLUECLAY],
	[95.0, Kind.SALT], [120.0, Kind.MARL], [140.0, Kind.SALT], [165.0, Kind.MARBLE], [195.0, Kind.SLATE],
	[215.0, Kind.MARBLE], [250.0, Kind.CRYSTAL], [290.0, Kind.COAL], [315.0, Kind.CRYSTAL], [360.0, Kind.WARMROCK],
	[410.0, Kind.MARBLE], [440.0, Kind.WARMROCK],
]
const LAST := 500.0

## The colour of a clod of each, for bits in the air and the dust.
const COLOURS: Array[Color] = [
	Color("#5c3d27"), Color("#b87243"), Color("#dcaf6a"), Color("#ece5d2"), Color("#bf5a41"), Color("#43877f"),
	Color("#8d9ba8"), Color("#7a559b"), Color("#75503a"), Color("#3a3a54"), Color("#f4c9be"), Color("#e2ebe7"),
	Color("#45a9cc"), Color("#6b4244"),
]


## The bands from about `deep`, as [start, kind, tint].
static func from(deep: float, count: int) -> Array:
	var found := []
	var n := 0
	while found.size() < count:
		var band := _band(n)
		if n == 0 or (_band(n + 1)[0] as float) > deep:
			found.append(band)
		n += 1
		if n < FIRST.size() - 1 or found.size() > 0:
			continue
		# Skip straight to about the right place, however deep that is.
		n = maxi(n, FIRST.size() + floori((deep - LAST) / 32.0) - 2)
	return found


static func _band(n: int) -> Array:
	if n < FIRST.size():
		return [FIRST[n][0], FIRST[n][1], Vector3.ONE]
	var past := n - FIRST.size()
	var top := LAST + past * 32.0 + _chance(past, 1) * 12.0
	# Never the same kind twice running.
	var kind := (1 + past * 5 + floori(_chance(past, 2) * 2.0)) % (NAMES.size() - 1) + 1
	var hue := Color.from_hsv(_chance(past, 3), 0.34, 1.0)
	return [top, kind, Vector3(hue.r, hue.g, hue.b) * 1.12]


static func _chance(n: int, salt: int) -> float:
	return (hash(Vector2i(n, salt * 7919)) & 0xffff) / 65536.0


static func wave(x: float, top: float) -> float:
	return sin(x * 0.55 + top * 2.1) * 0.22 + sin(x * 1.37 + top * 4.7) * 0.11 + sin(x * 3.1 + top * 1.3) * 0.035


static func band_at(x: float, deep: float) -> Array:
	var bands := from(deep - 1.0, 4)
	var here: Array = bands[0]
	for band: Array in bands:
		if deep >= band[0] + wave(x, band[0]) and band[0] > 0.0:
			here = band
	return here


static func kind_at(x: float, deep: float) -> int:
	return band_at(x, deep)[1]


static func colour_at(x: float, deep: float) -> Color:
	var band := band_at(x, deep)
	var colour := COLOURS[band[1]]
	var tint: Vector3 = band[2]
	return Color(colour.r * tint.x, colour.g * tint.y, colour.b * tint.z)
