extends Node3D
## A picture of the garden. godot --path . robot/garden_shot.tscn -- out=/tmp/garden.png find=teapot


func _ready() -> void:
	var said := {}
	for word in OS.get_cmdline_user_args():
		said[word.get_slice("=", 0)] = word.get_slice("=", 1)
	var garden := GardenView.new()
	add_child(garden)
	garden.camera.current = true
	var game := Game.new(3)
	game.take(1, "boot", 2.0)
	game.take(2, "teapot", 2.0)
	garden.open(game)
	if said.has("find"):
		garden.show_find(said.find)
	if said.has("hello"):
		garden.say_hello()
	for n in int(said.get("steps", "40")):
		garden.update(1.0 / 30.0)
		garden.clods._process(1.0 / 30.0)
		garden.pail._process(1.0 / 30.0)
	for turn in 3:
		await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(said.get("out", "/tmp/garden.png"))
	get_tree().quit()
