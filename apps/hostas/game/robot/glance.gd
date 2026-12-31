extends Node
## Takes a picture of the garden with nothing in front of it. From this folder's parent:
## xvfb-run -a godot --path . robot/glance.tscn -- night=4 mood=night left=0.9,0.5,1,0.2,0.7 aim=0,1 out=/tmp/x.png
## `play=30` plays that many seconds with nobody throwing first.

func _ready() -> void:
	var facts := {"night": "1", "mood": "evening", "left": "", "aim": "0,0", "out": "/tmp/glance.png", "play": "0"}
	for word in OS.get_cmdline_user_args():
		facts[word.get_slice("=", 0)] = word.get_slice("=", 1)
	var summer := Summer.new(4)
	summer.night = int(facts.night)
	summer._new_bed()
	var garden := Garden.new()
	add_child(garden)
	garden.dress(summer.bed())
	if int(facts.play):
		var dark := summer.lights_out()
		for i in int(facts.play) * 30:
			dark.step()
	var left: PackedFloat64Array = facts.left.split_floats(",", false)
	for i in left.size():
		summer.leaf[i] = left[i]
	garden.mood = {"evening": Garden.Mood.EVENING, "night": Garden.Mood.NIGHT, "day": Garden.Mood.DAY}[facts.mood]
	garden.aim = Vector2(float(facts.aim.get_slice(",", 0)), float(facts.aim.get_slice(",", 1)))
	var screen := get_viewport().get_visible_rect().size
	garden.eye.window = Rect2(0, 90, screen.x, screen.y - 180)
	for i in 4:
		for k in garden.plants.size():
			garden.plants[k].show_left(summer.leaf[k], 0.0)
		garden.show_slime(summer.slime)
		garden.light(0.0)
		garden.eye.settle(0.0)
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(facts.out)
	get_tree().quit()
