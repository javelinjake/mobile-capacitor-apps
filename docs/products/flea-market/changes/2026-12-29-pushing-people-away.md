# When somebody storms off, the next one doesn’t come either

Status: proposed
Size: small
Summary: Starting greedy and splitting the difference is the quickest way to play, which makes learning the people pointless; losing the next customer too would put that right.

## Why

The haggling is the game: everybody has a top price, and you learn to guess it. The spec says “being greedy doesn’t
work”, and its robot that always starts at double does badly. A sixth robot, written while building
[version one](../archive/2026-12-29-version-one.md), found that a slightly cleverer kind of greed works better than
anything a person is meant to learn.

It asks for double, and each time it’s turned down it goes halfway between that and what they’re offering.

| Way of haggling (200 games each) | Days to open the doors | Served a day |
| --- | --- | --- |
| **Double, then halfway** | **33** | 2.8 |
| Has learned each person | 36 | 8.3 |
| Always asks a fifth over | 43 | 8.3 |

Two people in three walk off, and it doesn’t matter. Somebody new takes their place, and the thing is still on the stall
to be made into something dearer. A tester who finds this will never open the notebook.

At the Sunday fair, with one day and no tomorrow, being greedy already mostly loses.

## What is there today

`HAGGLE` in `apps/flea-market/core/src/numbers.ts` and `ask` in `core/src/day/ask.ts`, both as they are in the playable.
A person who walks (`gone`) costs nothing but the sale. The spec’s three balance rules pass, and
`core/tests/balance.spec.ts` checks them. The sixth robot is in `core/src/robots/haggling.ts` and is only printed.

## What is needed

**When somebody storms off, the next person waiting doesn’t come either.** They heard. The game would say so: “Pat’s
gone, and so has whoever was behind her.”

| Way of haggling (40 games each) | Days now | Days with the change |
| --- | --- | --- |
| Double, then halfway | 33 | 43 |
| Always starts at double | 49 | 64 |
| Other greedy ways tried | | 45 to 47 |
| Has learned each person | 36 | 35 |
| Always asks a fifth over | 43 | 43 |

Two other fixes were tried and didn’t work: a silly price not moving their offer up at all, and a silly price costing
three patience in place of two.

It is a small change to `core/src/day/play.ts`, one line of words, and a new number for `RULES`, so that a phone with the
old rules can’t send a Sunday the server would work out differently.

A Sunday on the phone doesn’t say which rules it was played with (`FairGo` in `core/src/save/save.ts`). One left half
played over the update could then be impossible to carry on with. Write the rules number on each go in the same change,
and let one from the old rules be packed up as it stands.

## Done when

- “Double, then halfway” takes longer than “Has learned each person”, checked in `balance.spec.ts`.
- The spec’s three balance rules still pass.
- A tester who storms somebody off can say what it cost them.
