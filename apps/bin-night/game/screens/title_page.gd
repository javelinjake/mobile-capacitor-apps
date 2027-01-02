class_name TitlePage
extends Page
## The front. One button.

var logo: TextureRect


func _ready() -> void:
	logo = Ui.picture(self, "logo", Vector2(330, 200))
	Ui.pin(logo, 0, 46, 0, NAN)
	logo.offset_bottom = 246
	var under := sheet(10)
	Ui.para(under, "The bins go out tonight and you’re a fox. Get the chicken bones and get out before anybody looks.", 19, Ui.WHITE, Ui.bold)
	Ui.para(under, "Every garden’s got somebody’s shoe in it, too. You like shoes.", 17)
	Ui.button(under, "Over the fence", _go)


## The first time, straight into number 2. After that, the street.
func _go() -> void:
	if main.game.best[0] < 0:
		main.play(0)
	else:
		main.show_street()


func soil() -> float:
	return 0.37
