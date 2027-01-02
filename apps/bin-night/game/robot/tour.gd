extends Player
## Goes round the screens taking pictures, by pressing what you'd press.
##   xvfb-run -a godot --path . --fixed-fps 30 robot/tour.tscn -- out=/tmp/tour stops=title,play size=390x844
## Drawing's off while it waits or plays, so it needs --fixed-fps. Take that out if anything's ever drawn with
## the engine's own particles.

var out := "/tmp/tour"
var facts := {"stops": "title,play,oi,away,street,pause,settings,buy,den,move", "size": "390x844", "no": "8"}


func _ready() -> void:
	RenderingServer.render_loop_enabled = false
	for word in OS.get_cmdline_user_args():
		facts[word.get_slice("=", 0)] = word.get_slice("=", 1)
	out = facts.get("out", out)
	await start(Vector2i(int(facts.size.get_slice("x", 0)), int(facts.size.get_slice("x", 1))))
	for name in Settings.NAMES:
		if facts.has(name):
			main.settings.set(name, facts[name] == "1")
	main.settings_changed()
	for stop: String in facts.stops.split(","):
		await call("_" + stop)
	await stop()
	get_tree().quit()


## Everything keeps still for it, or he'd carry on with nothing pressed.
func _shot(name: String) -> void:
	var going := main._going
	main._going = false
	RenderingServer.render_loop_enabled = true
	await wait(5)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s.png" % [out, name])
	RenderingServer.render_loop_enabled = false
	main._going = going


## Some way down the street, with most of it done.
func _been_about() -> void:
	main.game = Game.new()
	main.game.bought = facts.get("bought", "0") == "1"
	var far := 17 if main.game.bought else 3
	for place in far:
		main.game.best[place] = [3, 2, 1, 3, 2][place % 5]
		main.game.shoes[place] = place % 4 != 2


func _title() -> void:
	main.show_title()
	await settle()
	await wait(40)
	await _shot("title")


func _play() -> void:
	main.settings.any_garden = true
	var no := int(facts.no)
	main.play(Street.place(no))
	await settle()
	for at in facts.get("at", "3").split("/"):
		await follow(way_through(no), float(at))
		await _shot("play_%d_%s" % [no, at])


## Stands in the light with a bone until somebody has a look.
func _oi() -> void:
	main.settings.any_garden = true
	main.play(0)
	await settle()
	main.get_on()
	main.night.got = 1
	main.night.bones_had = 1
	main.night.x = 9.0
	main.night.y = 0.0
	for i in 400:
		if main.night.seen > 0.45:
			break
		main.night.noise = maxf(main.night.noise, 70.0)
		hold(["right" if i / 20 % 2 == 0 else "left"] as Array[String])
		await wait(1)
	await _shot("seen")
	for i in 400:
		if main.night.over != Night.Over.NOT_YET:
			break
		hold(["right" if i / 20 % 2 == 0 else "left"] as Array[String])
		await wait(1)
	await wait(16)
	await _shot("shout")
	await wait(60)
	await _shot("oi")


func _away() -> void:
	main.play(0)
	await settle()
	await follow(way_through(2))
	await wait(14)
	await _shot("leap")
	await wait(70)
	await _shot("away")


func _street() -> void:
	_been_about()
	main.settings.any_garden = false
	main.show_street()
	await wait(4)
	await _shot("street")


func _start() -> void:
	main.play(0)
	await settle()
	await _shot("start_far")
	await wait(45)
	await _shot("start_half")
	await wait(50)
	await _shot("start")


func _pause() -> void:
	main.play(0)
	await settle()
	main.get_on()
	await wait(20)
	main.pause()
	await wait(20)
	await _shot("pause")


func _settings() -> void:
	main.show_settings()
	await wait(4)
	await _shot("settings")
	main.close_page()


func _move() -> void:
	main.settings.big_buttons = true
	main.show_settings()
	main.move_buttons()
	await wait(4)
	await _shot("move")
	main.show_street()


func _buy() -> void:
	main.game.bought = false
	main.show_buy()
	await settle()
	await wait(20)
	await _shot("buy")


func _den() -> void:
	_been_about()
	main.show_street()
	main.show_den()
	await wait(4)
	await _shot("den")
	main.close_page()
