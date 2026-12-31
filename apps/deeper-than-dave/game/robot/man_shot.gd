extends Node3D
## Him doing everything, to look at. With no words, a line-up of how he stands, walks and climbs with a tool; with
## swing=1, one swing of the tool a column at a time, along, down and up.
## godot --path . robot/man_shot.tscn -- out=/tmp/man.png tool=6 [swing=1]

const TURNS: Array[float] = [0.0, 0.18, 0.32, 0.42, 0.56, 0.72, 0.88]
const AIMS: Array[Vector2] = [Vector2(1, 0), Vector2(0.7, -0.7), Vector2(0, -1), Vector2(-1, 0.0), Vector2(0.5, 0.85)]

var _said := {"out": "/tmp/man.png", "tool": "6"}


func _ready() -> void:
	for word in OS.get_cmdline_user_args():
		_said[word.get_slice("=", 0)] = word.get_slice("=", 1)
	Lamplight.tell("daylight", 0.8)
	var look := int(_said.tool)
	var tall := 8.2
	if _said.has("swing"):
		_swings(look)
		tall = 10.4
	else:
		_ways(look)
	_studio(tall)
	for turn in 4:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(_said.out)
	get_tree().quit()


func _man(spot: Vector2, look: int, who := "man") -> Body:
	var man := Body.make(who)
	add_child(man)
	if who == "man":
		man.set_tool("tool%d" % look)
	man.position = Vector3(spot.x, spot.y, 0)
	return man


func _swings(look: int) -> void:
	for row in AIMS.size():
		var aim: Vector2 = AIMS[row].normalized()
		var side := signf(aim.x) if absf(aim.x) > 0.1 else 1.0
		for n in TURNS.size():
			var man := _man(Vector2(-4.5 + n * 1.5, 8.2 - row * 2.05), look)
			var yaw := side * lerpf(0.40, 0.78, absf(aim.x))
			# About where Pieces would start: his skin, a bit further in.
			var to := Vector2(0, 0.84) + aim * (0.42 if absf(aim.y) < 0.8 else 0.80)
			Swings.pose(man.pose, look, Tools.swing(look) if look < 11 else Tools.Swing.DRILL, TURNS[n], to, aim, yaw, side, 0.0)
			man.turned.rotation.y = yaw
			man.set_pose()
			var dot := MeshInstance3D.new()
			dot.mesh = SphereMesh.new()
			dot.scale = Vector3.ONE * 0.10
			add_child(dot)
			dot.position = man.position + Vector3(to.x, to.y, 0.0)


func _ways(look: int) -> void:
	var acts := [
		["stand", 0.0, 0.45], ["stand", 0.0, -0.45], ["walk", 0.2, 1.05], ["walk", 0.6, -1.05],
		["climb", 0.2, 0.55], ["fall", 0.1, 0.3], ["listen", 0.0, 0.95], ["cheer", 0.3, 0.45],
		["ride", 0.0, 0.35], ["back", 0.0, 2.8], ["dave", 0.0, 0.45], ["dave_digs", 0.6, -0.75]]
	for n in acts.size():
		var act: String = acts[n][0]
		var man := _man(Vector2(-2.7 + (n % 4) * 1.8, 5.4 - (n / 4) * 2.3), look, "dave" if act.begins_with("dave") else "man")
		var turn: float = acts[n][2]
		var side := signf(turn)
		match act:
			"stand", "back":
				Moves.stand(man.pose, 0.0, -side)
				Swings.carry(man.pose, look, "stand", -side)
			"walk":
				Moves.walk(man.pose, acts[n][1], 1.0, side)
				Swings.carry(man.pose, look, "walk", side)
			"climb":
				Moves.climb(man.pose, acts[n][1], side)
				Swings.carry(man.pose, look, "stow", side)
			"ride":
				Moves.ride(man.pose, 0.0, side)
				Swings.carry(man.pose, look, "stow", side)
			"fall":
				Moves.fall(man.pose, acts[n][1], side)
				Swings.carry(man.pose, look, "stow", side)
			"listen":
				Moves.listen(man.pose, 0.0, side)
				Swings.carry(man.pose, look, "stand", side)
			"cheer":
				Moves.cheer(man.pose, acts[n][1], -side)
				Swings.carry(man.pose, look, "stand", -side)
			"dave": Moves.hail(man.pose, 0.1, -1)
			"dave_digs": Swings.pose(man.pose, 6, Tools.Swing.DIG, acts[n][1], Vector2(-0.42, 0.02), Vector2(-0.35, -0.93), turn, -1.0, 0.0)
		man.turned.rotation.y = turn
		man.set_pose()


func _studio(tall: float) -> void:
	var back := MeshInstance3D.new()
	back.mesh = QuadMesh.new()
	back.mesh.size = Vector2(40, 40)
	back.position.z = -1.0
	var plain := StandardMaterial3D.new()
	plain.albedo_color = Color("#c79a62")
	back.material_override = plain
	add_child(back)
	var eye := Camera3D.new()
	eye.fov = rad_to_deg(atan(tall * 0.5 / 20.0)) * 2.0
	add_child(eye)
	eye.position = Vector3(0, tall * 0.5 - 0.3, 20)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-40, -24, 0)
	sun.light_energy = 0.5
	sun.shadow_enabled = true
	sun.shadow_opacity = 0.6
	sun.directional_shadow_max_distance = 40
	add_child(sun)
