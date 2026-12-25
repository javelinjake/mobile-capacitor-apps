# The whole village: 60 parts, nine places and the story

Status: built
Size: large
Summary: Steps 2 to 8 of the build order: every place, person and part, the shop, the story to its end, sound, and comfort and access.

Branch `claude/busy-cray-kbbenm`. Asked for after the first playtest, on 24 December 2026.

## Why

The gate handle was played on a phone and the feel was right, so the question it was built to answer is answered. The rest is the game around it.

## What is needed

- **An engine for a whole village.** Places of any number, painted as you walk in and dropped again when the phone needs the room. People who are somewhere different by time of day. Any of the 60 parts, not the one. A save on the device that survives a newer version of the game.
- **The rules around the jobs.** Orders, spools and printers to buy, the Saturday stall, people who work for you, the ticket and the way round it for anybody who would rather not pay.
- **The pages.** Measuring, the printer, the notebook with its map, the pegboard, orders, bedtime, the stall, the ticket, the title, settings and the shells, each upright and sideways.
- **Nine places and their insides**, each part broken before you fit it and working after.
- **The story**, chapter by chapter to its ending, with sound and music.
- **Comfort and access.** Bigger words, the phone's own font, steady lights, longer days, plastics named, and a way to be shown where to go.

## Choices made while building

**Getting about**

- The house has two floors: bedroom upstairs, kitchen under it, then the garden. Holding one arrow walks you the whole way out.
- People on the move are never in your way. Somebody you tap stops and waits for you. They come in and go out by doors that are open.
- The line under the picture says what to do next, and if something is in the way it says what, and what to do meanwhile.
- Once the tram runs, its stops on the map are buttons, in places the tram goes.

**Jobs**

- The page for choosing a plastic never says which is right, unless "Name the plastic" is on. A part in the wrong plastic goes in, cracks some days later, and is told kindly. Mending it again pays nothing.
- A cracked part looks broken again until you fit a new one, but nothing it opened shuts and nobody it brought goes away.
- What people do because of a repair (sleep well, queue, finish the jigsaw) shows the next morning, in the words and the picture together.
- A finished part lies on the printer that made it. Something sold goes on the shelf, where you box it up.
- With no money for the right plastic you can print in any you have, so running out of money never ends the game.
- The empty shop is called that until you buy it.

**The story**

- The line under the picture leads to the three scenes nobody asks you to: meeting Ida, Ida going down to Pat's, and Bex at the dark lens. The last of those was added so that Bex's "Shall we?" at the lighthouse door is answered: Ida still asks for the lens gear at least three mornings after the walking stick, as the spec says.
- The line hides while somebody is talking, upright as well as sideways, so it never says "62 orders to print" under two people meeting again.
- On the night of the light the line says nothing about orders or parcels. Everybody who is on the last tram is on it and nowhere else.
- Bex's last line says somebody is sitting on the step, and somebody is, until noon.

**The ticket**

- It is one purchase, bought through the store, kept in the save and remembered by the store. There is no account. In a dev build and in a browser it is free, and those words and that path are not in a store build at all.

**Counting**

- Off until the player says yes, asked once, the second time the game is opened, with two equal buttons. Closing the question is a no. Without a PostHog key it is never asked.

**Comfort**

- "Steady lights" or the phone's own setting for less motion stops everything that moves by itself. The shared hook for weak phones is not used here: it counts any phone with four cores or fewer as weak, and every iPhone reports four or fewer, so none would have had any movement.
- The light at the end goes round slowly and never flashes.

## How it is checked

- `core` has a test for every rule. `simulate` plays five kinds of player two hundred times each and holds five targets: an average walk under 20 seconds, under half the time walking, never more than 30 minutes between parts, at least 20 days, and everything bought that is meant to be.
- `check` reads the writing: every clue has to point at one plastic, and every part has to fit a printer you can have by then. Two clues still point at two, and are the owner's to reword: the dodgem corner's and the guard's whistle's.
- `playthrough.spec.ts` is a robot that plays the real game, start to end, by walking and pressing A.

## Done when

Someone can start on the first morning and reach the ending with all 60 parts fitted, upright or sideways, on a phone with no signal, and a script that plays it does the same on every build.

## Not part of this

The store pages, the price of the ticket in the two stores, and the closed test: steps 9 and 10, which need the owner's accounts.
