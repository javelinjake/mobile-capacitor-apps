# Finding your own way

Status: built
Size: medium
Summary: Footprints only when you ask for them, a line that counts the jobs and does not choose one, and broken things you can take on before anybody asks.

Branch `claude/busy-cray-kbbenm`. Asked for after the [second playtest](../playtests/2026-12-25.md), on 25 December 2026.

## Why

There was always something to follow, so nobody had a reason to look round. And people ask for one thing at a time with three mornings between, so from the pier on there was usually one job open.

## What was built

**The way (`core/src/play/glance.ts`, `app/src/game/way.ts`)**

- Footprints lead on the first morning until the gate handle is on, then to a job you tapped "Show me" on, then nowhere. As the gate opens you are told how to get them back.
- "Always show the way" in Settings is off to begin with. It is a new setting, so a phone that had the old one switched on starts with this one off.
- The line at the bottom says "3 things to mend, 1 printed, 2 people after a word". It still names what you are carrying, because you picked it up, and the few bits of news that nobody in the village would tell you.

**Finding (`core/src/rules/jobs.ts`, `core/src/play/finding.ts`)**

- 44 of the 60 parts can be found by looking at them. `findAfter` in `village.json` says what has to be mended first, which for most is nothing.
- The other 16 have to be asked for: every one that opens a place, the four that hand over a quarter of the drawing, and the rest of Bex's and Ida's story. Look at one of those and you are told who is after a word about it, or that somebody will be.
- A job you found never stops its owner asking for something else, and never makes them wait longer to. If they are standing there they tell you about it. If not, they do when you next talk, after any news of their own.

## Where this leaves the build spec

Two places on purpose: the spec has the footprints on from the start, and has every job asked for by somebody.

## How it is checked

- `core` has a test for every rule, in `finding.spec.ts` and `glance.spec.ts`.
- `simulate` has a sixth player, who looks into everything the moment they can. They hold all five targets and take 22 village days. The least allowed is 20, and the player who waits to be asked takes 27.
- `exploring.spec.ts` is the robot playing the real game that way, to the ending.
