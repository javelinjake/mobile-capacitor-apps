# Mudfest: how it works

Summary: The rules as built, what each kind of pretend organiser gets out of a weekend, which file holds each number, and where the game differs from the supplied spec.

The supplied [spec](SPEC.md) still describes the weekend, the crowd, the bands and the stars. This is what was added, what was
changed and where to look. Every number is in `apps/mudfest/core/src/config.ts`.

## The mud

The mud is a height map, four cells to a square each way (`mud.ts`). The rules and the picture read the same one, so what you
see is what slows people down.

- **Feet make it**, on wet ground, at the spec's rates: 42 crossings of a soaked square take it halfway, 277 of a dry one.
- **It behaves.** Above a certain slope it slumps, sooner when it is wet, and moving it never makes any or loses any. On the hill
  the rain carries it down to the gate.
- **It is there from the start.** Cows have been standing in the gateway all week (`bog` on each field), and people straight off
  the bus are six times as likely to walk into it and stick. Somebody loses a wellie within the first twenty seconds.

## Playing with it

| What | How | What it does |
| --- | --- | --- |
| Tractor | Draw a line from anywhere | Ploughs along it, pushing up to five squares' worth ahead of the blade and spilling the rest off both ends. The load is heaped where the line stops, lost for good through the hedge, or tipped in the slide |
| Pulling | Tap somebody who is stuck | Out with a pop and usually without a wellie. They and everybody near are happier, and pulls within 3.5 seconds of each other count as a run, each worth more than the last |
| Slide | £400, in the set-up tools | Runs on mud: starts a third full, uses some each go, and the tractor tops it up. A ride makes people very happy, very brown, and not bothered by mud for 42 seconds |
| Belly-flops | Nobody can stop them | In the rain, in deep mud, people having a lovely time throw themselves at it |

Tapping bare mud splashes it, and does nothing else.

## What pretend organisers get

`pnpm --filter @ld/mudfest-core robots 4 <field>`, 29 December 2026, four weekends each, stars out of nine:

| Organiser | Bottom Field | The Long Hill | The Water Meadow |
| --- | --- | --- | --- |
| Does nothing | 0.0 | 0.0 | 0.0 |
| Careless: about half of what is needed, a slide, busy crews, nothing done about the mud | 0.5 | 0.3 | 0.0 |
| Best: does everything well | 7.8 | 8.0 | 6.8 |
| Best, but books the cheaper band every time | 7.3 | 7.3 | 7.0 |
| Best, but never lays a board | 6.5 | 5.5 | 4.8 |
| Best, but no tractor, slide or pulling | 5.3 | 5.8 | 4.3 |
| Best, but ignores the mud altogether | 1.8 | 1.5 | 1.0 |

- Ignoring the mud altogether is the mistake that costs most. That is a test (at least three stars worse).
- There is more than one way to deal with it now: boards, the tractor and the slide each cover for some of the others.
- **Bands do not matter enough yet.** The cheaper ones cost half a star at most and leave about £6,500 more in the tin. The spec
  found the same, and it is still true.
- The best organiser is a program that sees everything. How a person gets on is not known: nobody has played it yet.

## Trouble

All fifteen, in `core/src/trouble.ts` with their words in `app/src/lib/words.ts`. The five the spec left open are a wedding party at
the wrong field (fourteen more people, all needing the loo later), a headliner who wants the loos moved, a badger (fence off
the middle of the field, or let him dig), a man selling his own chips over the fence, and sunburn. The wedding and the badger
last for the rest of the day.

## Where it differs from the spec

| Spec | Built | Why |
| --- | --- | --- |
| One flat canvas, 390 by 520 | A 3D field in three.js, with the flat one kept for phones that cannot draw it | The owner asked for much better graphics |
| Mud is a penalty, boards are the cure | The table above | The owner asked for the mud to be fun, and the spec itself says boards are the only answer |
| Boards at £45 | £45, £60 and £90 across the three days, and they get dirty: a filthy one is nearly as bad as the mud | The spec's own suggestions |
| Save the seed and the taps, replay on opening | Save the whole moment, in two checked copies | Opens at once on a slow phone, and a change to the rules cannot turn a half-finished weekend into a different one. The same seed and taps are still the same weekend, and a test holds it to that |
| `apps/mudfest/src/engine` and `packages/game-kit` | `apps/mudfest/core`, and the repo's shared packages | How every other game here is laid out |
| Music written or licensed | A tune for each size of band made from arithmetic | Nothing to licence or download. It can be replaced one tune at a time (`app/src/lib/audio/music.ts`) |
| £4.99 after Friday | Everything is open, nothing is sold | Needs store accounts and a decision on the price |

## Settings

Sound, music, vibration, motion, how hard the phone works at drawing, less rain, and stopping the clock for every sign. If frames keep
coming late the game drops to 30 a second by itself, and draws a little less sharply from the next launch.
