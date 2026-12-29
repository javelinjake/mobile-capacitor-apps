class_name WordsPage
extends Page
## A page of plain words: is this gambling, privacy, and who made what.

const GAMBLING: Array[String] = [
	"Is this gambling?",
	"No. You never put real money in and you never get any out, and there’s nothing in here you can lose.",
	"Every coin you drop is free, the machine can’t take your money away, and it plays the same however long you’ve been at it.",
]
const PRIVACY: Array[String] = [
	"Privacy",
	"Your game stays on your phone. There’s no account, no adverts and nothing watching what you do.",
	"This test version doesn’t send anything anywhere, not even how many ducks you’ve got.",
]


func _init(words: Array[String], small := "") -> void:
	super(words[0], true)
	for line: String in words.slice(1):
		body.add_child(Style.label(line, Style.plain, 25, Style.INK, true))
	if small:
		body.add_child(Style.label(small, Style.plain, 15, Style.QUIET, true))


## The people whose work is in here, and what they ask us to say about it.
static func credits() -> WordsPage:
	var made := WordsPage.new(["Who made what", "The game, the pictures and the sounds are by Lewis Digital.", "The lettering is Bungee, by David Jonathan Ross, and Outfit, by the Outfit Project Authors. Both are used under the SIL Open Font License 1.1.", "It runs on the Godot Engine. This is its licence:"], _flow(Engine.get_license_text()))
	return made


## The licence comes with its lines already broken for a wider page than this.
static func _flow(text: String) -> String:
	return "\n\n".join(Array(text.strip_edges().split("\n\n")).map(func(part: String) -> String: return part.replace("\n", " ")))
