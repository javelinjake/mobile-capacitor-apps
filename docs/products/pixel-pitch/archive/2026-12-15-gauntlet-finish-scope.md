# Keep Gauntlet finishes separate when switching clubs

Status: built
Size: small
Summary: Keep the original taps and retry key for one club’s match without reusing them for the next account on the device.
Priority: 1

## What happened

During the [follow-up review](../research/2026-12-15-main-review/report.md) at `4b2d3e8`, a local Chromium check used the mock account store and the real `finishReliably` helper with a recording stand-in for its send function. This isolates the outgoing request. It makes no claim about a live player's score.

1. Sign in as the first mock manager. Finish the first Mixed match for week 123 with taps `[120, 340]` and return a successful answer.
2. Sign out and sign in as the second manager in the same document. Finish that club's first Mixed match for week 123 with `null`, letting the chance go.
3. Both sends used the first key and `[120, 340]`. The second club's decision was lost before the request reached the API.

[The match ID](../../../../apps/pixel-pitch/core/src/gauntlet-match.ts#L28-L29) includes week, ladder and attempt. It is unique within one club. [The client map](../../../../apps/pixel-pitch/app/src/features/game/lib/gauntlet-finish.ts#L13-L22) lives for the page and uses only that ID. Closing and reopening a ladder should preserve one decision for the same club. Switching clubs needs a different entry.

## What to change

- Scope an in-flight finish to the stable club ID and match ID. Pass the club identity through [the finish hook](../../../../apps/pixel-pitch/app/src/features/game/lib/use-gauntlet-finish.ts) from the same game snapshot that supplied the match. Drop obsolete entries on a change of session. Check that a late answer cannot update the next club's cache.
- Keep reusing the original key and taps on a same-club retry or a return to a pending match. Avoid retaining every settled match indefinitely.
- Separately, the [finish endpoint](../../../../apps/pixel-pitch/api/cms/actions/gauntlet.ts#L154-L175) still accepts old clients without a match ID. Agree when to require the ID and week. Test how an older client recovers before retiring that compatibility path.

## Done when

A test in one page session sends two different keys for two clubs at the same week, ladder and attempt. It preserves the second club's own taps, including `null`, in both orders. A same-club retry after a lost response still uses the original key, settles once and cannot change a later match.

## Built

On main in M0 of the [master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md).

- **Club scope (2077773).** A pending finish is keyed by club and match. A send stops when the cached club changes, and a settled entry is released.
- **Monday's reset (4370476).** The view carries each ladder's `lastWeekRun`. A finish reads its saved result from its own week, and a reopened ladder watches or settles last week's match and labels it.
- **Lost kick-off (c330acd).** A kick-off keeps one key and team per next match id until answered. After a lost answer the ladder adopts the match it started, and a resend replays the first answer.
- **Older clients.** No build without match ids reached a store, and a web app takes the new shell when reloaded, so the window closed before release. A finish must name `matchId` and `week`. Without both it gets 426 `gauntlet-update-app` and the run is untouched. The updated app then finishes that match by its id, or the next kick-off settles it at its base result.

API integration tests cover the refused old shape, a finish refused after the reset and the view's last-week run. Unit and Playwright tests cover account switching, the cross-week read, reopening after midnight and a lost kick-off. Check backgrounding, a screen lock and reopening the app on a phone before release.
