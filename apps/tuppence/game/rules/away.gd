class_name Away
## Dad minds the machine while the game is shut. He's worked out afterwards, never played out: half the
## usual rate for as long as you were gone, up to four hours. His back.

## He has one of these to say each time, in turn.
const LINES: Array[String] = [
	"He only nodded off twice.",
	"He says a man asked for change and he “dealt with it”.",
	"He’s made friends with the seagull. This may be a problem.",
	"He’s read the whole paper and most of the instructions.",
	"He told a coach party he owned the place.",
	"He had a go himself. He’d rather not say how it went.",
	"There are crumbs in the coin slot. He doesn’t know why.",
	"He’s been singing. People have been very nice about it.",
	"He moved a tuppence that was “annoying him”.",
	"He’d like it noted that he didn’t bang the glass. Much.",
]


## Pence, or nothing if you weren't gone long enough or the phone's clock has gone backwards.
static func pay(usual: float, left_at: float, now: float, longer := 1.0) -> float:
	var gone := now - left_at
	if left_at <= 0.0 or gone < Config.AWAY_LEAST:
		return 0.0
	return usual * minf(gone, Config.AWAY_MOST * longer) * Config.AWAY_SHARE


static func line(times: int) -> String:
	return LINES[posmod(times, LINES.size())]
