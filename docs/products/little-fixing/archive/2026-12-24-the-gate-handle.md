# The gate handle: one room, the garden, and both ways up

Status: built
Size: medium
Summary: The first morning is playable: hear Bex out, look at the gate, print a handle, fit it and walk out, with the phone upright or sideways.

Step 1 of the build order, played on a phone on 24 December 2026. What follows is how it stood then; [the whole village](2026-12-24-the-whole-village.md) carries on from it, and has replaced some of it.

## Why

The game rests on two things nobody can judge from a drawing: whether walking about feels right under a thumb, and whether turning the phone half way through is as easy as it sounds. This is the smallest piece that answers both, on one job played start to finish.

## What is there

- **Three places.** Your bedroom, the kitchen under it, and the front garden with the lane outside the gate. Bex is wherever the job needs her words.
- **One job.** The gate handle: look at the hole, choose a plastic, wait or sit on the bed, pick it up, fit it. The wrong plastic fits too, and cracks later.
- **Both ways up.** Upright the village is a small screen in a printed handheld with solid buttons. Sideways it fills the phone, with see-through buttons over it.
- **Controls.** Arrows, a joystick, a joystick that follows the thumb, or just tapping; three sizes; A and B on either side; how solid the sideways buttons are. Each way up remembers its own way of walking and size.
- **The light** through five times of day, and one sound: the click when a part goes in.

## How it fits together

- `core` holds the rules and knows nothing about screens. It takes a save and returns a new one.
- `app/src/game/session.ts` holds the one save while the game runs, and is the only thing that calls the rules.
- Phaser (`app/src/world`) draws what the session says and takes no touches. React (`app/src/features`) draws the handheld, the buttons and the pages, and passes every press to the session.
- Turning the phone changes the size of Phaser's canvas and which buttons React draws. The session is not told, except to let go of anything held.

## Choices made while building

- The arrows are four separate keys with nothing drawn in the middle, rather than one joined plus. A thumb can still start there and slide out onto one.
- One frame never counts for more than a twentieth of a second, so coming back to the app does not jump the clock.
- A press of A half way between two tiles waits for the tile. If you are steering towards something from there, you turn to it first.
- On the smallest phones both sets of buttons shrink to fit, and no arrow goes under 44 points.
- All five plastics are in sight at once, with a few words each. On the smallest phones that page covers the buttons too. Sideways it takes the right half, and the picture slides left so you can still see yourself.
- Turning the phone does not stop a walk you tapped. Leaving the app does.
- When a handle in the wrong plastic cracks, Bex says so as you wake. The gate stays open, and mending it again pays nothing.
- At the end of the lane, "Start again" asks first.
- Half of a split screen gets the village edge to edge: there is no room in it for a handheld.
- "Which way up" is on the Controls page only in the app on a phone. Browsers and tablets do not let a game choose.

## Not in this step

- The village was not saved when the app closed. The choices on the Controls page were.
- Measuring was a line of speech, not something you did.
- The high street. Walking out of the lane ended with a card.

## Done when

- [x] The gate opens in a browser, both ways up, at phone and tablet sizes.
- [x] The owner has played it on a phone and said how walking feels: [playtest notes](../playtests/2026-12-24.md).
