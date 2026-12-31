extends Node3D
## A line-up of him doing everything, to look at.

func _ready() -> void:
	var out := "/tmp/man.png"
	for word in OS.get_cmdline_user_args():
		if word.begins_with("out="):
			out = word.trim_prefix("out=")
	Lamplight.tell("daylight", 0.8)
	var acts := [
		["stand", 0.0], ["dig", 0.0], ["dig", 0.35], ["dig", 0.75],
		["walk", 0.2], ["climb", 0.2], ["fall", 0.1], ["listen", 0.0],
		["digside", 0.0], ["digside", 0.4], ["digup", 0.0], ["cheer", 0.3],
		["dave", 0.0], ["ride", 0.0], ["closeup", 0.0], ["back", 0.0]]
	for n in acts.size():
		var act: String = acts[n][0]
		var t: float = acts[n][1]
		var man := Body.make("dave" if act == "dave" else "man")
		add_child(man)
		man.position = Vector3(-2.7 + (n % 4) * 1.8, 5.4 - (n / 4) * 2.1, 0)
		var turn := 0.45
		match act:
			"stand", "closeup": Moves.stand(man.pose, 0.0, -1)
			"dig": Moves.dig(man.pose, t, Vector3(0, -0.15, 0.55), -1, 0)
			"digside":
				Moves.dig(man.pose, t, Vector3(0, 0.6, 1.0), -1, 0)
				turn = 1.1
			"digup": Moves.dig(man.pose, t, Vector3(0, 1.7, 0.5), -1, 0)
			"walk":
				Moves.walk(man.pose, t, 1.0, -1)
				turn = 1.1
			"climb":
				Moves.climb(man.pose, t, -1)
				turn = 0.7
			"ride": Moves.ride(man.pose, t, -1)
			"fall": Moves.fall(man.pose, t, -1)
			"listen":
				Moves.listen(man.pose, t, -1)
				turn = -1.0
			"cheer": Moves.cheer(man.pose, t, -1)
			"dave": Moves.hail(man.pose, 0.1, -1)
			"back":
				Moves.stand(man.pose, 0.0, -1)
				turn = 2.8
		man.turned.rotation.y = turn
		man.set_pose()
	var floor_ := MeshInstance3D.new()
	floor_.mesh = QuadMesh.new()
	floor_.mesh.size = Vector2(30, 30)
	floor_.position.z = -1.0
	var plain := StandardMaterial3D.new()
	plain.albedo_color = Color("#c79a62")
	floor_.material_override = plain
	add_child(floor_)
	var eye := Camera3D.new()
	eye.fov = 24
	add_child(eye)
	eye.position = Vector3(0, 3.6, 20)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-40, -24, 0)
	sun.light_energy = 0.5
	sun.shadow_enabled = true
	sun.shadow_opacity = 0.6
	sun.directional_shadow_max_distance = 40
	add_child(sun)
	for turn in 4:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(out)
	get_tree().quit()
