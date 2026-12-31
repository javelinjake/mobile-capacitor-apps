class_name Flung
extends Node3D
## One going over the fence, with how far it went written over it.

const LASTS := 2.1
const GRAVITY := 9.5

signal landed(how: Night.Threw, at: Vector3)

var _crawler: Crawler
var _how: Night.Threw
var _speed: Vector3
var _spin: Vector3
var _time := 0.0
var _down := false
var _lands := 0.0
var _label := Label3D.new()


func _init(crawler: Crawler, dir: Vector2, metres: float, how: Night.Threw, greenhouse: Vector3) -> void:
	_crawler = crawler.come_off()
	_how = how
	var from := crawler.position
	# However you flicked it, it goes over the fence if you flicked it up at all.
	var way: Vector2 = dir.normalized()
	if way.y > -0.25:
		way = Vector2(way.x, -0.25).normalized() if way.y < 0.35 else way
	_lands = clampf(0.62 + metres * 0.018, 0.7, 1.5)
	var to := Vector3(from.x + way.x * metres * 0.42, 0.0, from.z + way.y * (6.0 + metres * 0.42))
	if how == Night.Threw.SMASH:
		to = greenhouse
	_speed = (to - from) / _lands
	_speed.y = (to.y - from.y) / _lands + GRAVITY * _lands * 0.5
	_spin = Vector3(-9.0 - metres * 0.12, 3.0 * signf(way.x), 2.0)
	add_child(crawler)
	crawler.position = from
	_write(from, Words.threw(metres, how), {Night.Threw.GONE: Color("e6f08c"), Night.Threw.BACK: Color.WHITE}.get(how, Color("ffb0a0")))


func _write(from: Vector3, line: String, colour: Color) -> void:
	_label.font = load("res://fonts/Lato-Black.ttf")
	_label.font_size = 72
	_label.pixel_size = 0.0056
	_label.outline_size = 22
	_label.outline_modulate = Color("17261c")
	_label.modulate = colour
	_label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	_label.no_depth_test = true
	_label.render_priority = 10
	_label.outline_render_priority = 9
	_label.text = line
	_label.position = Vector3(clampf(from.x, -1.35, 1.35), 1.4, clampf(from.z - 0.9, -4.4, 3.4))
	add_child(_label)


func _process(delta: float) -> void:
	_time += delta
	if _time < _lands:
		_speed.y -= GRAVITY * delta
		_crawler.position += _speed * delta
		_crawler.rotation += _spin * delta
	elif not _down:
		_down = true
		_crawler.visible = false
		landed.emit(_how, _crawler.position)
	var swell := 1.0 + 0.35 * exp(-_time * 11.0) * sin(_time * 24.0) if _time < 0.6 else 1.0
	_label.scale = Vector3.ONE * minf(1.0, _time * 9.0) * swell
	_label.position.y += delta * 0.35
	var fade := clampf((LASTS - _time) * 2.2, 0.0, 1.0)
	_label.modulate.a = fade
	_label.outline_modulate.a = fade
	if _time > LASTS:
		queue_free()
