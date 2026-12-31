class_name AskPage
extends Page
## A question with two answers, or something to read with one.

var _title: String
var _words: Array[String]
var _yes: String
var _no: String
var _on_yes: Callable
var _on_no: Callable


func _init(title: String, words: Array[String], yes: String, on_yes: Callable, no := "", on_no := Callable()) -> void:
	super()
	_title = title
	_words = words
	_yes = yes
	_on_yes = on_yes
	_no = no
	_on_no = on_no


func _ready() -> void:
	shade()
	var under := sheet(12)
	Ui.para(under, _title, 30, Ui.WHITE, Ui.title)
	for i in _words.size():
		Ui.para(under, _words[i], 18 if i == 0 else 17, Ui.WHITE if i == 0 else Ui.PALE)
	Ui.button(under, _yes, _on_yes)
	if _no:
		Ui.button(under, _no, _on_no, false)


func back() -> bool:
	if _no:
		_on_no.call()
	else:
		_on_yes.call()
	return true
