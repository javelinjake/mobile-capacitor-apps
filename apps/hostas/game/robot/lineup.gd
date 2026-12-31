extends Node
## Everybody and everything, close up, for a look at the art. `which=slugs|toys|kit|helpers`, `mood`, `out`.

func _ready() -> void:
	var facts := {"which": "slugs", "mood": "evening", "out": "/tmp/lineup.png", "held": "0"}
	for word in OS.get_cmdline_user_args():
		facts[word.get_slice("=", 0)] = word.get_slice("=", 1)
	var garden := Garden.new()
	add_child(garden)
	garden.dress(0)
	garden.mood = {"evening": Garden.Mood.EVENING, "night": Garden.Mood.NIGHT, "day": Garden.Mood.DAY}[facts.mood]
	garden.show_slime(Slime.new())
	for plant in garden.plants:
		plant.visible = false
	var names: Array = Crawler.ROWS if facts.which in ["slugs", "toys"] else ["beer", "ring", "shells", "lettuce", "catfood", "grapefruit", "wool", "worms", "pond", "mound"] if facts.which == "kit" else ["hedgehog", "frog", "duck", "brown_duck"]
	var crawlers: Array[Crawler] = []
	for i in names.size():
		var at := Vector2((i % 3 - 1) * 0.95, (i / 3 - 1) * 0.95)
		if facts.which in ["slugs", "toys"]:
			var slug := Slug.new(names[i], at)
			slug.big = 1.25
			slug.dir = Vector2.from_angle(-1.57 + (i % 3 - 1) * 0.7)
			var crawler := Crawler.new(slug, facts.which == "toys", false)
			crawler.held = facts.held == "1"
			crawlers.append(crawler)
			garden.add_child(crawler)
		else:
			var paint := Models.paint("solid" if facts.which == "kit" else "walker")
			var made := Models.piece(Models.mesh(facts.which, names[i]), paint)
			made.position = Vector3(at.x, 0, at.y)
			made.scale = Vector3.ONE * (0.42 if names[i] in ["ring", "worms"] else 0.95)
			made.rotation.y = 0.5 if facts.which == "helpers" else 0.0
			garden.add_child(made)
			if names[i] == "pond":
				made.add_child(Models.piece(Models.mesh("kit", "water"), Models.paint("water")))
	var screen := get_viewport().get_visible_rect().size
	for i in 14:
		for crawler in crawlers:
			crawler.follow(1.0, i * 0.1, 0.1, 1.0 if facts.mood == "night" else 0.0)
		garden.light(0.0)
		garden.eye.window = Rect2(Vector2.ZERO, screen)
		garden.eye.settle(0.0)
		garden.eye.position = Vector3(0, 6.6, 3.9)
		garden.eye.look_at(Vector3(0, 0, 0.15))
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(facts.out)
	get_tree().quit()
