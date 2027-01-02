extends Node
## Takes the pictures of the shoes for the den, and of him in a bin for the app's icon, from the same shapes that
## are in the garden. Run it after changing one, then art/logo.py, and import again:
##   xvfb-run -a godot --path . robot/portraits.tscn

const SHOT := 1024
const WHERE := "res://art/pictures/"

var _view := SubViewport.new()
var _eye := Camera3D.new()
var _stand := Node3D.new()


func _ready() -> void:
	_view.size = Vector2i(SHOT, SHOT)
	_view.transparent_bg = true
	_view.own_world_3d = true
	_view.msaa_3d = Viewport.MSAA_4X
	_view.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(_view)
	var world := WorldEnvironment.new()
	world.environment = Environment.new()
	world.environment.background_mode = Environment.BG_COLOR
	world.environment.background_color = Color(0, 0, 0, 0)
	world.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	world.environment.ambient_light_color = Color("c6d0f2")
	world.environment.ambient_light_energy = 0.62
	_view.add_child(world)
	var lamp := DirectionalLight3D.new()
	lamp.rotation_degrees = Vector3(-48, 34, 0)
	lamp.light_energy = 0.72
	lamp.light_color = Color("fff0d2")
	_view.add_child(lamp)
	_eye.fov = 24.0
	_view.add_child(_eye)
	_view.add_child(_stand)
	for place in Street.many():
		var no := Street.no(place)
		await _shoot("shoe_%d" % no, Paints.piece("bits", "shoe_%d" % no), Vector3(0.25, 0.42, 1.0), Vector3(0.10 if no == 30 else 0.0, 0.06, 0), 0.78 if no == 30 else 0.62, Vector2i(264, 186))
	await _in_a_bin()
	get_tree().quit()


func _shoot(name: String, what: Node3D, from: Vector3, middle: Vector3, wide: float, size: Vector2i) -> void:
	_stand.add_child(what)
	_eye.look_at_from_position(middle + from.normalized() * wide / tan(deg_to_rad(12.0)) * 0.5, middle, Vector3.UP)
	for i in 3:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var picture := _view.get_texture().get_image()
	picture.convert(Image.FORMAT_RGBA8)
	var used := picture.get_used_rect().grow(6).intersection(Rect2i(0, 0, SHOT, SHOT))
	picture = picture.get_region(used)
	var fit := minf(size.x / float(used.size.x), size.y / float(used.size.y))
	picture.resize(maxi(1, int(used.size.x * fit)), maxi(1, int(used.size.y * fit)), Image.INTERPOLATE_LANCZOS)
	picture.save_png(ProjectSettings.globalize_path(WHERE + name + ".png"))
	what.queue_free()
	await get_tree().process_frame


## Up out of a bin with his tea in his mouth.
func _in_a_bin() -> void:
	var scene := Node3D.new()
	scene.add_child(Paints.piece("kit", "bin_0"))
	var held := Node3D.new()
	held.transform = Transform3D(Basis(Vector3.UP, -0.95) * Basis(Vector3.BACK, 0.98), Vector3(0.06, 0.55, 0.02))
	scene.add_child(held)
	var fox := FoxView.new()
	held.add_child(fox)
	_stand.add_child(scene)
	fox.look_at_this = Vector3(3.0, 1.45, 2.3)
	fox.carry("bone")
	for i in 70:
		await get_tree().process_frame
	_stand.remove_child(scene)
	await _shoot("app", scene, Vector3(0.10, 0.20, 1.0), Vector3(0.05, 1.20, 0), 1.14, Vector2i(900, 900))
