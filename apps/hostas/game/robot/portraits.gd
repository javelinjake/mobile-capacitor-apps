extends Node
## Takes the little pictures for the buttons and Who's who, of the same shapes that are in the garden. Run it
## after changing one, and import again:
## xvfb-run -a godot --path . robot/portraits.tscn

const SHOT := 768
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
	world.environment.ambient_light_color = Color("cfd9ee")
	world.environment.ambient_light_energy = 0.62
	_view.add_child(world)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, 38, 0)
	sun.light_energy = 0.8
	sun.light_color = Color("fff2dc")
	_view.add_child(sun)
	_eye.fov = 24.0
	_view.add_child(_eye)
	_view.add_child(_stand)
	await _everybody()
	await _kit()
	await _for_the_icon()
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


func _everybody() -> void:
	for kind in Crawler.ROWS:
		for cars: bool in [false, true]:
			var slug := Slug.new(kind, Vector2.ZERO)
			slug.dir = Vector2(1.0, 0.42).normalized()
			slug.wobble = 0.30
			slug.big = 1.0
			var crawler := Crawler.new(slug, cars, false)
			for i in 10:
				crawler.follow(1.0, 0.0, 0.1, 0.0)
			await _shoot(("car_" if cars else "who_") + kind, crawler, Vector3(0.0, 0.62, 1.0), Vector3(0, 0.08, 0), 1.0, Vector2i(320, 230))
	var hedgehog := Models.piece(Models.mesh("helpers", "hedgehog"), Models.paint("walker"))
	hedgehog.rotation.y = -1.05 - PI * 0.5 + 0.9
	await _shoot("who_hedgehog", hedgehog, Vector3(0.0, 0.55, 1.0), Vector3(0, 0.2, 0), 1.35, Vector2i(320, 230))


func _kit() -> void:
	for what: StringName in Things.ALL:
		var made := KitOut.new(what, 1.0)
		var wide := 1.25
		match what:
			&"worms":
				made = null
				var packet := Models.piece(Models.mesh("kit", "packet"), Models.paint("solid"))
				await _shoot("kit_worms", packet, Vector3(0.0, 1.3, 1.0), Vector3(0, 0.03, 0), 0.5, Vector2i(150, 110))
				continue
			&"copper":
				wide = 2.7
			&"ducks":
				wide = 1.7
			&"pond":
				wide = 1.7
		await _shoot("kit_" + what, made, Vector3(0.0, 0.95, 1.0), Vector3(0, 0.35 if what == &"ducks" else 0.05, 0), wide, Vector2i(150, 110))


## A chewed leaf or two and whoever did it, for art/logo.py to put on the icon.
func _for_the_icon() -> void:
	var group := Node3D.new()
	var plant := Plant.new(0, 2)
	plant.show_left(0.80, 0.0)
	group.add_child(plant)
	var slug := Slug.new(&"orange", Vector2(0.10, 0.12))
	slug.dir = Vector2(0.75, -0.55).normalized()
	slug.big = 1.55
	slug.wobble = 0.3
	var crawler := Crawler.new(slug, false, false)
	for i in 10:
		crawler.follow(1.0, 0.0, 0.1, 0.0)
	crawler.position.y = 0.62
	group.add_child(crawler)
	await _shoot("app", group, Vector3(0.0, 2.1, 1.0), Vector3(0, 0.3, 0), 2.5, Vector2i(640, 640))
