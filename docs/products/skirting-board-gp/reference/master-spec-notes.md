# What the master specification changes

Summary: How the Lewis Games master specification (edition 1.0, 16 December 2026) applies to Skirting Board GP after the first playtest.

The whole document is kept as supplied in [platform](../../platform/reference/LEWIS-GAMES-MASTER-SPEC.md). Its sections 1 to
5 come first where it disagrees with itself; its section 8 is the same v2 specification as [SPEC.md](SPEC.md), kept as a
technical baseline. The design study (v1.1) it contains as section 7 was read as well.

## It agrees with the rebuild

- Skirting Board GP first, bedroom to hallway, with no shop, ads or sign-in in the test build.
- Show one thing at a time, with its price and what it does. The first upgrade comes early.
- Full pay for up to 24 hours away. No reset that is only a chore.

## Where the owner's playtest wins

| It says | The game does | Why |
| --- | --- | --- |
| "Largely automatic", "no compulsory tapping" | Tapping is the main way to earn | The owner played the automatic version and asked for a clicker. Nothing is locked behind tapping: the cars alone still build every track (flyover in about 16 minutes, hallway in about 40, against 1:21 and 7:37 when tapping), and from the flyover on a crew taps for the player |
| The hallway opens at 50 laps, a second car at 24 seconds | The player buys each car and track | A layout that changed by itself was part of what went wrong |
| Keep the original lap and motor calculations to compare against, selectable in development | Kept with their tests in `core/src/baseline`, not selectable in the app | The two must never share a save, and the owner has already compared them by playing |

## It sets the next step

Not resets for their own sake: a small **career** (Bedroom, Landing, Study), one race brief in each, a saved car set-up and a
two-car relay, tested by whether a player can say what they want to try on their third run. Moving on is earned by finishing
a brief. Any reset reward counts lifetime work once, so ten empty restarts give nothing. Proposed in
[make it last](../changes/2026-12-16-make-it-last.md).
