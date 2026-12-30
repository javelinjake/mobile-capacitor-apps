class_name MendedCard
extends VBoxContainer
## Where the shop was, on a machine that's been broken and mended: there's nothing left to buy, so it's
## the five prizes and which of them you haven't got.

signal fresh_asked
signal another_asked

var _title := Style.label("", Style.heavy, 23)
var _line := Style.label("", Style.plain, 19, Style.QUIET)
var _row := HBoxContainer.new()
var _another := Style.link("Play another machine")
var _again := Style.link("Start again from scratch")
var _sure := false
var _shown := -1


func _init() -> void:
	add_theme_constant_override("separation", 2)
	for words: Label in [_title, _line]:
		words.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		add_child(words)
	_row.size_flags_vertical = Control.SIZE_EXPAND_FILL
	add_child(_row)
	var links := HBoxContainer.new()
	links.alignment = BoxContainer.ALIGNMENT_CENTER
	links.add_theme_constant_override("separation", 34)
	add_child(links)
	for link: LinkButton in [_another, _again]:
		link.custom_minimum_size.y = 54
		link.add_theme_font_size_override("font_size", 19)
		links.add_child(link)
	_another.pressed.connect(func() -> void: another_asked.emit())
	_again.pressed.connect(func() -> void:
		if _sure:
			fresh_asked.emit()
		_sure = true
		_another.visible = false
		_again.text = "Sure? Tap again. You keep your prizes."
		get_tree().create_timer(4.0).timeout.connect(func() -> void:
			_sure = false
			_another.visible = true
			_again.text = "Start again from scratch"
		)
	)


func show_play(play: Play) -> void:
	if _shown == play.prizes.size():
		return
	_shown = play.prizes.size()
	var left := play.missing_here().size()
	_title.text = "Keith’s mended it. %s" % ("That’s all five." if left == 0 else "One prize to find." if left == 1 else "%d prizes to find." % left)
	_line.text = "Nothing left to buy." if left else "Nothing left to buy or find. Lovely."
	for old in _row.get_children():
		old.queue_free()
	for place in Prizes.EACH:
		var prize := Prizes.number(play.machine, place)
		var picture := TextureRect.new()
		picture.texture = Prizes.picture(prize)
		picture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		picture.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		picture.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		picture.mouse_filter = Control.MOUSE_FILTER_IGNORE
		if prize not in play.prizes:
			picture.material = PrizePage.grey()
		_row.add_child(picture)
