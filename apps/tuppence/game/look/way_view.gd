class_name WayView
extends Node3D
## What a machine's own way of playing looks like. What it does is in coins/ways/. Penny Falls has nothing
## extra to draw, so it gets this one.

var stage: Stage
## What this does to the light in the machine.
var light := 1.0


static func of(way: Way, new_stage: Stage) -> WayView:
	var view: WayView
	if way is Street:
		view = StreetView.new(way)
	elif way is Floating:
		view = FloatingView.new(way)
	elif way is TwoShelves:
		view = TwoShelvesView.new(way)
	elif way is Train:
		view = TrainView.new(way)
	else:
		view = WayView.new()
	view.stage = new_stage
	view.begin()
	return view


## Builds whatever it needs. The stage is there by now, though not all of what's on it.
func begin() -> void:
	pass


func _solid(shape: String, paint: ShaderMaterial) -> MeshInstance3D:
	var piece := MeshInstance3D.new()
	piece.mesh = Shapes.mesh(shape)
	piece.material_override = paint
	add_child(piece)
	return piece
