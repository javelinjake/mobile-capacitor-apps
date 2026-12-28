# Stars and levels: something to beat when nobody else has driven

Status: built
Size: large
Summary: Three star times on every track with a pace car to chase, and a set of tracks to work through at any time, with mates’ ghosts on the ones they have driven.

From the [playtest of 28 December](../playtests/2026-12-28.md). The owner chose levels beside today’s track, not in place of
it (“Build both”), and it was built the same day on `claude/vibrant-einstein-a307kp`.

## Why

The game needs mates to be any good, and nearly everybody starts without one. First to drive, or alone, you get an empty
road and no idea whether your lap was quick. There is also one track a day and then nothing left to do for free.

## What is there today

- Up to three mates’ ghosts and your own best. No other opponents.
- Groups of 2 to 20 people, joined by a link or a code. Those are the friends: no second list is needed.
- One free track a day. Past days come with a season.

## What is proposed

**1. Stars on every track.** Three times to beat, worked out from the quick robot’s lap of that track:

| | Time to beat | On the middle track of the winter |
| --- | --- | --- |
| One star | 1.5 times the quick lap | 34.8 seconds |
| Two stars | 1.25 times | 29.0 seconds |
| Three stars | 1.05 times | 24.3 seconds |

Checked on all 90 winter tracks: a car nobody steers never gets a star (its best is 1.53 times the quick lap), and the
ordinary robot gets one star on 40 of them. Real people’s times should settle these numbers.

**2. A pace car.** When fewer than three mates are on the road, a plain grey car drives the next star you have not got.
It is the quick robot’s lap, slowed to the star’s time, so it needs nothing from the server but its steering. It says what
it is (“Two stars”) and never looks like a person.

**3. Levels.** Tracks that stay, in cups of ten, free. One star opens the next track, and 18 of a cup’s 30 stars open the
next cup. Five cups to begin with: 50 new tracks from the same track maker, named and checked like the winter’s. A track
shows your stars and time, and your mates’ times. Any mate who has driven it is on the road with you.

**4. Today’s track stays**, with stars and the pace car added. It is what a group does together, and it starts again each
day. The week’s table is unchanged.

## What it does not change

The car, the steering, the groups, and what a season sells: missed days, corner times and colours.

## The other way: levels in place of today’s track

Simpler to explain. It loses the reason to come back tomorrow, the week’s table and the season as it is sold now, and it
puts the game beside its nearest rival, Hot Lap League, which the spec says already has ghosts and far more tracks.

## Done when

- Nobody ever drives an empty road, first lap included
- Every result says how many stars it earned and how far off the next one is
- Stars are worked out by the server from the steering, like the time
- A mate’s ghost is on every level they have driven, and nobody outside your groups can be seen
- A level can be driven with no signal once it has been opened

## What was built, and where it differs

| Part | Where |
| --- | --- |
| Star times, and the next one to go for | `core/src/stars/star-times.ts` |
| The pace car: the quick robot’s lap, slowed | `slowed` in `core/src/lap/replay.ts`, `lineUp` in `app/src/features/drive/line-up.ts` |
| Cups, and what opens what | `core/src/levels/` |
| The 50 tracks | `content/data/levels.json`, from `make:levels`; easiest first in each cup |
| The list, the locks and who has driven what | `api/cms/race/levels.ts`, `api/cms/actions/levels.ts` |
| The screens | `app/src/features/levels`, `app/src/features/drive/star-news.ts` and `after-lap.ts` |

- **Every quick lap is saved with its track**, at both speeds, and checked when it is loaded. Star times come from it, so
  the phone, the server and the pace car can never disagree.
- **Stars are not stored.** They are worked out from your best time each time. Either car’s stars count, against its own
  times, and the better of the two is the one shown.
- **In the first cup an ordinary robot driver earns a star on every track**, so nobody should be stuck at the start. It
  earns one on about half of the rest.
- **A level belongs to no one group.** Everybody in any of your groups is in its table and can be raced.
- **The phone fetches the next level while you are on this one**, so with no signal you can win a star and carry on. The
  laps are sent in order when there is some.
- **A level can be looked at before it is open** by somebody who asks the server directly. That is on purpose: it is what
  lets the phone have the next one ready. A lap of it is refused.

## Still to find out

Whether the star times are right for people. They were set with robots. A driver much clumsier than the ordinary robot
takes about twice the quick lap, which is not enough for one star.
