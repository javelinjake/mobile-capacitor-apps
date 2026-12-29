class_name LostProperty
## Things that turn up in a big fall. They aren't worth anything. That's why nobody came back for them.

const ALL: Array[String] = [
	"a flip-flop", "half a stick of rock", "somebody’s tooth", "a very old chip", "a tram ticket", "the other flip-flop",
	"a button", "Keith’s glasses", "a raffle ticket", "sand", "a plastic fork", "a library card", "a small crab",
	"a hearing aid", "a birthday candle", "one glove", "a marble", "a note that says SORRY",
]


static func pick(random: RandomNumberGenerator) -> String:
	return ALL[random.randi_range(0, ALL.size() - 1)]
