class_name OnTop
extends Node3D
## The prizes stood on top of the machine, looking out over the arcade.

const APART := 2.5
const SIZE := 0.92

var _head: Vector3
var _shown: Array[int] = []
var _clock := 0.0


func _init(head: Vector3) -> void:
	_head = head


func show_prizes(standing: Array[int]) -> void:
	if standing == _shown:
		return
	_shown = standing.duplicate()
	for old in get_children():
		old.queue_free()
	for i in standing.size():
		var piece := MeshInstance3D.new()
		piece.mesh = Shapes.mesh(Prizes.kind_of(standing[i]))
		var paint := CoinView.prize_paint(Prizes.find(standing[i]).paints)
		paint.set_shader_parameter("in_machine", false)
		paint.set_shader_parameter("shine", Looks.art(Prizes.machine_of(standing[i]), "shine.png"))
		piece.material_override = paint
		piece.position = _head + Vector3((i - (standing.size() - 1) / 2.0) * APART, 0.42 * SIZE - 0.1, -0.1)
		add_child(piece)


func how_many() -> int:
	return _shown.size()


func _process(delta: float) -> void:
	_clock += delta
	var i := 0
	for piece: MeshInstance3D in get_children():
		# They look about a bit. Nothing you could swear to.
		piece.basis = Basis(Vector3.UP, sin(_clock * 0.7 + i * 2.1) * 0.35).scaled(Vector3.ONE * SIZE)
		i += 1
