# M5 · Match history, favourites and memorable moments

Status: built
Size: large
Summary: Match history, favourites and memorable moments.

[Master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## 7. Phase 5 — Match history, favourites and memorable moments

Create a match history section accessible through the existing football navigation.

### Initial limits

- Retain the latest **60 full match reports** across supported competitions.
- Allow **10 permanently pinned favourite matches** outside the rolling limit.
- Retain existing historical fixture records according to their current rules.
- Make the limits configurable.
- Do not sell additional favourite slots initially.

Each history entry should show both clubs, score, competition, result, key moment and favourite status.

Allow filtering by:

- All matches.
- League.
- Cups.
- Gauntlet.
- Friendlies.
- Favourites.

A favourite must preserve the complete match report and starting player appearances.

Use an owner-scoped paginated read endpoint and an authenticated, idempotent favourite action. Keep query caches scoped to the signed-in club and clear them on account change.

Keep loaded reports readable offline. The service worker continues to cache only the application shell. Use the established application data-cache conventions for private match data.

If a favourite change fails, restore the previous visible state and allow retry.

### Additional recommendation

Introduce a **Goal of the Week** feature after the replay library is stable.

Once per week, select three eligible highlights from the manager's own matches and allow them to choose a favourite. Save the chosen moment to their club history.

Start with a personal selection. Public competitions, voting and exported video sharing should be separate future proposals.

## Progress

Built on main; the history needs a phone check. Goal of the Week is not built: the plan puts it after the replay library is stable, and that waits on M4's animation work.

- **History.** `/history`, linked from League, Results (**All your matches**): all six filters, 20 a page with older pages on request, each row with the rival, competition, day, key moment, score, result and star. A match opens as its full time, highlights and all, with its star. Every page and match seen is in the persisted query cache, per signed-in user, so they open offline; the service worker still caches only the shell.
- **Favourites.** `POST /api/game/reports/favourite` (authenticated, idempotent, rate limited): the caller's own match only; at most `matchday.history.favourites` (10), counted with the club row locked; pinning one already pinned changes nothing. Favourites are never pruned. The offline game does the same (`setMockFavourite`). The star changes at once and goes back, with the reason, if the server does not confirm it.
- **Limits.** `matchday.history.keep` (60) and `favourites` (10), configurable; no extra slots for sale. Existing fixture records are unchanged.
- **Key moment.** `ReportSummary.key`: the featured moment and its label. `momentLabel` and `momentName` moved to core so the server names it as full time does.
- **Switch.** `matchday.switches.history` is now on by default; off hides the link and refuses favourites.
- **Checked.** Core 717 and app unit tests (offline favourites); the api's reports suite (owner only, the limit, repeat pins); in the browser at 375×812: the list, pinning, the Favourites filter and opening a saved match with its replay.
