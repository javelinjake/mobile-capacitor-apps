# Gauntlet fixes from the 15 December review

Status: built
Size: medium
Summary: A lost finish never strands a match, nothing kicks off while hidden, one match at a time, the moment under reduced motion, Monday's new week, and the Tactics Room link.

## Why

The [15 December review](../research/2026-12-15-main-review/report.md) found three high and two significant problems
in the Gauntlet, and a wrong link.

## What was built

- **A lost finish answer.** A match has an id and its week (`core/src/gauntlet-match.ts`). The app sends each match's
  finish with one Idempotency-Key and the same taps, retries a transient failure with a growing pause, and on a refusal
  reads the saved run, which keeps the last result (`last`, migration `20261215_115119_gauntlet_last`). A finish for a
  match no longer in play is refused (`gauntlet-match-settled`, `gauntlet-no-match`) and never settles a later one.
- **Nothing starts while hidden.** Hiding the page cancels the between-games window and auto-play; coming back needs a
  tap (`GauntletLadder.tsx`).
- **One match at a time** across the ladders, checked under the club lock (`gauntlet-playing-elsewhere`). The Gauntlet
  screen shows "Resume <ladder>", and a ladder page takes up a match in play it has not handled.
- **Reduced motion.** The moment is offered at its minute on the server clock (`gauntletMomentAt`) or when the report
  reaches it; the finish waits while it is being played.
- **Monday.** `use-gauntlet-view.ts` reads the week again when it resets and on return to the app, and never shows last
  week's cached copy as this week's (home, ladder, Ready now). A match finishes against its own week; last week's match
  left at full time is settled at its base result before the new week's head start and podium.
- **Tactics Room.** The stuck screen links to `/stadium?tab=grounds` and says the league it opens in (`GauntletStuck.tsx`).
- Tests: core, api (`gauntlet.spec.ts`: a lost answer paid once, a late finish after another device, two kick-offs at
  once, last week's leftover), app unit (`gauntlet-finish.spec.ts`), e2e (`gauntlet.spec.ts`, five journeys).

## Left

- A finish refused across Monday shows the error instead of the saved result (the view holds this week's runs only);
  the server side is safe.
- A lost kick-off answer is recovered by reading the view again, not by retrying with the same key.
- Screen lock and switching apps on a real phone (hiding was simulated in Chromium).
- The long e2e journey ("climbs on auto-play ... starts again next week", about 3.5 minutes) ran out of its 200-second
  wait once under the full suite's load and passed on the next run and alone.
