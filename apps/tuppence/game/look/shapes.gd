class_name Shapes
## Fetches the shapes the art scripts write, and works out where a picture was taken from.


static func mesh(name: String) -> Mesh:
	var scene: Node = (load("res://art/%s.glb" % name) as PackedScene).instantiate()
	var found: Mesh = (scene.find_children("*", "MeshInstance3D", true, false)[0] as MeshInstance3D).mesh
	scene.free()
	return found


## What the art scripts say about the pictures: the camera, the bulbs and so on.
static func facts() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string("res://art/plates.json"))


## Where the game's camera stands when nothing is moving it.
static func stand(facts_of: Dictionary) -> Transform3D:
	var target := Vector3(facts_of.target[0], facts_of.target[1], facts_of.target[2])
	var tilt := deg_to_rad(facts_of.pitch)
	var from: Vector3 = target + Vector3(0, sin(tilt), cos(tilt)) * facts_of.distance
	return Transform3D(Basis.IDENTITY, from).looking_at(target)


## Turns a place in the machine into a place on the finished picture.
static func plate_eye(facts_of: Dictionary) -> Projection:
	var wide := 1.0 / float(facts_of.across)
	var lens := Projection(Vector4(wide, 0, 0, 0), Vector4(0, wide / float(facts_of.tall), 0, 0), Vector4(0, 0, 0, -1), Vector4.ZERO)
	return lens * Projection(stand(facts_of).affine_inverse())
