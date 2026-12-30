class_name Route
## Where to go when the game's scene starts afresh, which it does for every machine. The side stalls,
## today's fifty and the last surprise are scenes of their own, and this is how they hand you back.

const GAME := "res://main.tscn"
const STALLS: Array[String] = ["res://stalls/duck_stall.tscn", "res://stalls/tin_stall.tscn"]
const FIFTY := "res://stalls/fifty_go.tscn"
const RATTLE := "res://stalls/rattle.tscn"

## Straight on to the machine, not the first screen.
static var straight_in := false
## On to the page with every machine on it.
static var to_arcade := false
## Whether the side stall is on the way to the next machine, or somebody just fancied a go.
static var next_door := false


static func go(node: Node, scene: String) -> void:
	PhysicsServer3D.set_active(true)
	Engine.time_scale = 1.0
	if node.get_tree().current_scene and node.get_tree().current_scene.scene_file_path == scene:
		node.get_tree().reload_current_scene.call_deferred()
	else:
		node.get_tree().change_scene_to_file.call_deferred(scene)


## Everything's put in its place by its `_process`, which comes after the first picture of a new scene has been
## drawn. While a phone gets a machine ready that picture can be up for a second. So a scene does this last.
## It's done more than once, as words only know how tall they are once they've been told how wide.
## Each is asked by hand: nothing can be added to a node while `propagate_call` is going through it.
static func set_out(scene: Node) -> void:
	var everything := scene.find_children("*", "", true, false)
	everything.push_front(scene)
	for i in 3:
		for node: Node in everything:
			# One of them may have been taken away by another.
			if not is_instance_valid(node):
				continue
			if node.is_processing() and node.has_method(&"_process"):
				node.call(&"_process", 0.0)
			if node is Container:
				node.notification(Container.NOTIFICATION_SORT_CHILDREN)
			if node is Label:
				(node as Label).update_minimum_size()


## Which stall is between a machine and the next.
static func stall_after(machine: int) -> String:
	return STALLS[machine % STALLS.size()]
