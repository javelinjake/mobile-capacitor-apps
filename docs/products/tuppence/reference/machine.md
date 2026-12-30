# How the machine works

Summary: How Tuppence is drawn and how its coins move, and the numbers that matter.

## The picture

The aim is a machine that looks like a photograph and still runs at full speed on a phone. All six machines work the same way: they share their shapes, and each has its own pictures in `art/<machine>/`. `Style.wear` puts the words and buttons in the machine's colours, so it has to run before any screen is made.

1. **The machine is a finished picture laid over real shapes.** Blender draws it once with proper light: reflections, soft shadows, glowing bulbs. The game has the same shapes as simple models and shines that picture back onto them from where Blender's camera stood (`look/plate.gdshader`). Because the shapes are real, coins pass behind the frame, and the view can lean as you tilt the phone.
2. **The coins are drawn live**, each on its own. Each reflects a small map of the inside of the machine (`shine.png`), with its design stamped into the metal, and a different amount of wear. Polishing them makes them shinier.
3. **Shade comes from a view from above.** Each frame, a small picture of how high the coins are is drawn from the top, then blurred. Any coin or shelf can then tell how closed-in it is (`shade_at` in `look/light.gdshaderinc`). It costs far less than real shadows and looks softer.
4. **The colours match.** The game bends bright light into colour the same way Blender does (`film`), so live coins sit in the drawn machine without a join.

### Drawing things that move

Don't draw anything that moves or changes with a `MultiMesh`. It's the usual way to draw lots of the same thing, and it works on a computer and on an emulator. On the owner's phone the picture stays as it was, so the coins hung still while the game went on ([what happened](../playtests/2026-12-29.md)).

So each coin is its own `MeshInstance3D`, about 300 things to draw in all. The shader still needs to know which coin it's drawing, and a coin's thickness tells it: each is drawn up to a fourteenth thicker than it is, too little to see (`TELL` in `look/coin_view.gd`). The bulbs are one shape that never changes, and `look/lights.gdshaderinc` works out how bright each is from the time. `tests/look_test.gd` fails if a batch comes back.

### How the pictures are packed

`art/squeeze.py` sets this. Big pictures are squeezed the way a photo is (WebP at 90%), which takes a cabinet from 6.8 MB to about 0.24 MB. Side by side, the difference can't be seen. Two things have to stay as they are, and `tests/look_test.gd` checks both:

- **`coins.png` is kept exact, and so is `shine.png`.** They hold numbers for the light to use, not colours. The coin faces say which way the metal leans, and squeezed they look stained.
- **Every picture on the machine has mipmaps**, which are smaller copies of itself for when it's drawn small. Without them the coins are covered in specks that crawl as they move. 0.2.0 went out like that.

Godot does neither for a new picture, so run the script after adding one, then import again.

### On a slow phone

If a phone can't keep up, `look/quality.gd` draws the 3D slightly smaller, in four steps. Words and buttons stay sharp.

The camera's lens slides rather than tilts, so the machine sits between the money and the shop on any shape of screen. Godot's own functions for turning a place into a spot on screen don't allow for that slide; use `Eye.see` and `Eye.way_to`.

## The coins

Godot's physics (Jolt) moves them, sixty steps a second, in units where a coin is 1 across.

- The top shelf slides back and forth. A wiper holds its coins still as it goes back, so the front ones drop.
- A coin over the front is won. One in the gaps at the sides is lost, until **Block the sides**.
- Slippery coins slide apart and look sparse; grippy ones pile up and stop falling. `COIN_FRICTION` is the balance.
- The game opens with a pile the robot made earlier (`coins/pile.json`). It tries many and keeps the one that starts dropping coins soonest, because a pile that has settled does nothing for the first dozen taps.
- **The pile never lies still.** Pushed only by the shelf, the lower pile moves just when a coin lands behind it, and looks like a picture the rest of the time. So the bed draws it back a little as the shelf goes back, and helps it on as the shelf comes forward (`SHUFFLE_BACK`, `SHUFFLE_ON`).
- The front strip of the bed is polished (`LIP`), so coins go over in ones and twos and not only in heaps.
- With nobody dropping coins for 15 seconds the shelf slows down. At full speed it would slowly shake the machine empty.
- A coin you've just dropped is always a shiny one, so you can follow it down.
- Coins aren't saved, only money, upgrades and prizes.

Different phones can round sums differently, so two games never match coin for coin. The rules don't mind: only what falls is counted, and only once. A test checks that every coin is always accounted for.

**How full a machine gets is what it costs a phone**, as every coin is worked out and drawn. They settle at 150 to 230 with everything bought. The ghost train once settled at 320 because its shelf never got longer; pushing further halved that and earned the same. A test keeps every machine under 260.

## Each machine's own way

What's different about a machine is one script in `coins/ways/`, chosen by `way` in `rules/machines.gd`. It can take the pins away, change how coins fall, add a second shelf or put something in the pile. How it looks is the script of the same name in `look/ways/`, and what it sounds like is `_way` in `reactions.gd`.

| Machine | Way | What it does |
| --- | --- | --- |
| Penny Falls | `way.gd` | Nothing of its own |
| Golden Mile | `street.gd` | Some gaps between the pins are lit. A coin through one is worth double, and lights another stretch of the front. All of them lit is the switch-on, so that party piece isn't charged by winning coins |
| Treasure Cove | `buried.gd` | A chest in the pile, which only pays if it's shoved over the front. Another turns up after 25 coins |
| Space Race | `floating.gd` | No pins and hardly any pull. Falling coins go where you slide or tilt. A star makes a coin worth five times as much |
| The Big Tuppence | `two_shelves.gd` | Two shelves, half a turn apart. A coin that lands on the side that's lit is worth double |
| Ghost Train | `train.gd` | A train crosses every so often. Each coin aboard raises what all of them pay |

- **Dad doesn't do tricks.** Only coins you've dropped count, or the best way to play would be not to.
- **A miss is an ordinary coin.** No trick takes anything away, and a test holds that.
- `robot/tricks.tscn` plays a machine and prints how often its trick came off, and what share of the money it made.

### Prizes on top

Each prize does one small thing once it's standing on the machine. What it does is in `rules/prizes.json`, in words (`does`) and numbers (`gives`), and `rules/powers.gd` adds three of them up. Read a power with `play.power("name")`. They only ever help; a test checks every one.

### Your lucky 2p

It has a turn in the hopper like any other coin, and it's the only one that comes back. Lost down the side or taken by the gull, Dad finds it. Your scratches are kept in the save as lines, not as a picture (`rules/lucky.gd`), and `look/lucky.gdshader` cuts them into the metal.

### Slow motion

`camera.gd` turns `Engine.time_scale` down for the biggest fall there's been. The physics takes fewer steps a second and the drawing still slides between them, so it stays smooth. The picture is the screen itself, cut to the glass, with the buttons hidden for that one frame. `album.gd` puts it in the phone's photos or hands it to another app. It needs no permission on Android 10 and later; before that, the button to keep it isn't there.

## Going between machines

Every machine starts the game's scene again from fresh, and `route.gd` remembers where you were off to. The side stalls, today's fifty and the last surprise are scenes in `stalls/`, on one shared base (`stall.gd`). A stall has a painted backdrop, and what moves is drawn live in front of it.

Every scene's `_ready` ends with `Route.set_out(self)`, which puts everything in its place before the first picture. Without it a phone shows a second or so of words piled up in the corner while it gets the machine ready. It asks each node one at a time: `propagate_call` stops anything being added while it runs, and the coins go missing.

`Play` holds the machine you're at. The rest wait in `others` exactly as you left them, so any can be picked up again (`rules/save_game.gd`). **Play another machine** is at the top of the prizes and of Settings once one's broken, and on a mended machine's card, so the arcade is never more than two taps away. One you've broken comes back mended: everything on it, nothing to buy, and the next prize to land is always one you haven't got.

**Today's fifty** is the same for everybody because the date is the seed, for the pile as well as the coins. It goes round the first five machines in turn. Nothing counts days in a row.

## The extras

What they do to the coins is in `coins/extras.gd`, how they look is in `look/show.gd` and `look/gull_view.gd`, and what they sound and feel like is in `reactions.gd`. Every number is in `rules/config.gd`.

- **They push real coins.** The tide shoves whatever it reaches, a cannonball weighs as much as fourteen coins, and a meteor is a thump from below. Nothing is awarded that didn't fall off the front.
- **Their size follows you.** The gull and the dares pay in seconds of what you've been making lately, so they matter as much at the end as at the start.
- **The party piece keeps pace.** Dropping two or three coins at a time doesn't charge it any faster.
- **Banging has a temper.** Each bang adds a third, and it calms down over about twenty seconds. A bang can't lift a coin out of the glass; a test holds that.
- A dare is only offered if it can be done: how many you must win depends on how fast coins have been falling.

## The endings

Each machine ends its own way (`coins/ending.gd`), but always in the same order: whatever holds the coins stops, everything comes out, and you keep what you sweep up. The last machine turns to gold instead, and leaves one coin for you to drop.

## Coins while you're out

Once Dad's been bought on the machine you're at, he keeps dropping coins while the game is shut: from ten minutes, up to four hours, at half what you were making. The phone's clock could be wound forward to cheat, and that only spoils it for the person doing it. Wound back, it pays nothing.

## How long it takes

Timed by a robot that plays much as a person does: a tap every second or two, the cheapest upgrade as soon as it can, the party piece when it's ready, most gulls, some dares and the odd bang on the glass. It has a go at each machine's own trick six times in ten, and arrives with three prizes on top. The aim is from the spec, apart from the ghost train's.

| | Aim | Robot | Longest wait for one upgrade |
| --- | --- | --- | --- |
| Penny Falls | 12 minutes | 13 | 2 minutes |
| Golden Mile | 34 | 32 to 34 | 5 |
| Treasure Cove | 48 | 45 | 8 |
| Space Race | 62 | 58 | 10 |
| The Big Tuppence | 78 | 72 | 10 |
| Ghost Train | 40 | 32 to 33 | 7 |

That's a bit over three and a half hours to the first ending, and more than four with the ghost train. Finding every prize takes longer. The long waits are the last few upgrades of each machine, when there's the most going on, and the bar for the last one fills as you go. Whether they feel right is for a person to say.
