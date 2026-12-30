# Tuppence

A seaside coin pusher you upgrade until it breaks. Tap the glass, a 2p drops, the shelf shoves the pile, and what falls off the front buys something sillier. For anyone who has fed a jar of coppers into one of these on holiday.

- Code: `apps/tuppence/` (`game` is the Godot project, `art` makes its pictures and sounds)
- How to run, build and test it: [`apps/tuppence/README.md`](../../../apps/tuppence/README.md)
- How it works inside: [reference/machine.md](reference/machine.md)

It is the only app here made with Godot, so the rules about React, Capacitor, DaisyUI and the shared packages don't apply to it.

How the documents here work: [product documents](../README.md).

<!-- docs:index -->

## Now

| Change | Status | Size | Summary |
| --- | --- | --- | --- |
| [Every machine its own game](changes/2026-12-30-its-own-game.md) | building | large | Each machine plays differently, any machine can be played again, and there's a ghost train, a lucky 2p, prizes with powers, two side stalls, a daily fifty and a second ending. |

## Playtests

| Document | Date | Summary |
| --- | --- | --- |
| [Playtest, 30 December 2026](playtests/2026-12-30.md) | 2026-12-30 | Played right through. "It's good". Asked for ideas for what to add. |
| [Playtest, 29 December 2026](playtests/2026-12-29.md) | 2026-12-29 |  |

## Research

| Document | Date | Summary |
| --- | --- | --- |
| [What could be added to Tuppence?](research/2026-12-30-ideas.md) | 2026-12-30 | 39 ideas for the owner to choose from. The biggest gap is that the five machines look different but play the same: nine of the twelve upgrades are shared by all of them. |
| [Could Tuppence be made without Godot?](research/2026-12-29-without-godot.md) | 2026-12-29 | Yes, with three.js in the shared app stack, at something like 20 MB instead of 42. It means building the same game twice, so stay with Godot, which can be brought down to about 29 MB. |

## Reference

| Document | Date | Summary |
| --- | --- | --- |
| [How the machine works](reference/machine.md) |  | How Tuppence is drawn and how its coins move, and the numbers that matter. |

## Archive

| Change | Status | Date | Summary |
| --- | --- | --- | --- |
| [All five machines, and things to do while you play](archive/2026-12-29-all-five-machines.md) | built | 2026-12-29 | The other four machines, 20 more prizes, the ending, coins while you're out, and four extras that turn up as you play. |
| [The first ten minutes](archive/2026-12-29-first-playtest.md) | built | 2026-12-29 | Penny Falls, the first machine, playable from the first coin to breaking it in about ten minutes, in Godot, with the finished look. |

<!-- /docs:index -->
