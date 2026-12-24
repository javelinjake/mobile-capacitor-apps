# How the flock, the robot dog and the trial work

Summary: Where each part of the game lives, how to tune it and prove a field is fair, and what the server does and does not check.

## The flock

`core/src/flock`. `stepFlock(flock, field, want, seconds)` moves everything on by a sixtieth of a second, in place. The
five rules are the spec’s, and every number is in `numbers.ts`. The first tests compare it with the prototype on the
design canvas, sheep by sheep (`core/tests/fixtures/prototype.json`): change a number and they fail, so change them on
purpose, then run the robot.

A step takes about 0.13 ms for 300 sheep on a server’s processor. It has not been timed on a phone.

- The field grows with the flock (`makeField`), and the camera pulls back by the same amount.
- Walls, bridges, a second gate and the road are data on a field (`core/src/fields`). The gate, the wall and the hedges
  are the prototype’s; the rest were written for this repo.
- The car stops for sheep and for the dog, and beeps. It can never hit anything.

## The robot dog

```bash
pnpm --filter @ld/thatll-do-core robot            # all thirty fields, ten goes each, both dogs: under a minute
pnpm --filter @ld/thatll-do-core robot trials     # two years of weekly trials
```

A field is fit when the quick dog and the slow dog both get every sheep home in all ten goes, inside half the time a
player has. The time a player has is at least three times the slow dog’s middle result, rounded up to the next 15 seconds.
The tests run a shorter version, and a field that fails does not ship.

## One go at a field

`app/src/components/play`. `play-loop.ts` turns frames into sixtieths and says how it ended; `use-play.ts` joins it to the
drawing, the steering, the sounds and the app being put down; `steering.ts` is the finger, the keys and the controller;
`feedback.ts` decides what is felt: when they have scattered, how dark it is, what the line of help says.

They count as scattered when at least six at once are closer than 40 to the dog (fewer in a small flock). Running at a
bunch catches 6 to 19 of them. A steady push from behind mostly catches none.

The drawing is `app/src/components/field`: the ground once, each kind of sheep once in 24 directions, then stamps.

## What is saved

`core/src/save`, kept by `createSavedGame` from `@ld/offline` in two alternating slots on the phone. The save takes the
strays off as a field ends, before the result is drawn, so closing the app on that screen changes nothing. It also keeps
the flock from before, which is what “Again” and the neighbour put back.

## The weekly trial

The same field, sheep and starting places for everybody, made from the week’s Monday (`core/src/trial`). A week turns over
at midnight in the UK.

Alone, it needs no server. With a table, the phone keeps every go and sends it when it can, through the outbox, with one
key for each go. The server:

- takes a go for this week or, for a day after it ends, last week’s
- keeps each go once, whatever is sent again, and at most three of them
- refuses a time no dog could run, and more strays than there were sheep
- works out the table, and who has won each week that is over

### Not checked

**The server does not check that a time was really run.** The spec’s way is to ask for the steering and play it back, the
way another game does. The step is plain and repeatable, so it can be added: keep the drag of each go, send it with a
suspicious one, and run `stepFlock` over it on the server. Until then, somebody determined could put a false time on
their own mates’ table. It wins nothing but Midnight’s coat.
