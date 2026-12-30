class_name Dad
extends MeshInstance3D
## Dad's hand, or whoever's helping. It comes down from the top of the glass with a coin, lets go and leaves.

const WIDE := 2.64
const TALL := 6.6
const SIZE := 0.62
## How far through his wait he starts reaching in, and how far into the next one he's gone.
const REACH_AT := 0.52
const GONE_BY := 0.3
## Where the coin is in the picture, measured up from the middle.
const COIN_AT := -2.75

var _with_coin: Texture2D
var _empty: Texture2D
var _paint := ShaderMaterial.new()
var _x := 0.0
var _last := 0.0


func _init(machine: int, facing: Basis) -> void:
	_with_coin = Looks.art(machine, "dad.png")
	_empty = Looks.art(machine, "dad_empty.png")
	var card := QuadMesh.new()
	card.size = Vector2(WIDE, TALL) * SIZE
	mesh = card
	basis = facing
	_paint.shader = preload("res://look/card.gdshader")
	material_override = _paint
	visible = false


## `coming` runs from 0 to 1 and starts again when he lets go. `aims_at` is where he'll drop.
func show_coming(coming: float, aims_at: float) -> void:
	var let_go := coming < GONE_BY
	if not let_go:
		_x = aims_at
	visible = coming > 0.0 and (let_go or coming > REACH_AT)
	if not visible:
		return
	var down := 1.0 - pow(coming / GONE_BY, 2.0) if let_go else 1.0 - pow(1.0 - (coming - REACH_AT) / (1.0 - REACH_AT), 3.0)
	_paint.set_shader_parameter("picture", _empty if let_go else _with_coin)
	position = Vector3(_x, Tuning.DROP_Y, 0.15) + basis.y * (-COIN_AT * SIZE + (1.0 - down) * 4.4)
