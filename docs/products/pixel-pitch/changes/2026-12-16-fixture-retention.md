# Fixture rows: keep what is read, prune the rest

Status: proposed
Size: small
Summary: League fixture rows grow by about 2.5 MB a club a year and nothing reads old ones; keep the current season and the recent list, prune the rest.

## Why

The [save growth measurement](../research/2026-12-16-save-growth/report.md) found one store that grows without limit: `fixtures`, one row per league match, about 2,920 a year at about 1 KB each. A five-year club holds 12 to 15 MB of them, against 20 to 30 KB for its club row and a capped 450 KB of saved reports. At scale this is most of the database.

## What reads a fixture today

- The League screen's recent results: the newest few, by `kickoffAt` (`game.live.ts`, `readFixtures(limit)`).
- A played chance revising a recent match: one fixture by number (`fixtureChanges` in `mutate-club.ts`).
- A club saved before the league table was stored: its current tier's fixtures, once, to rebuild the table (`withTable`).

Nothing reads a fixture older than the current season once its saved report has gone. Careers, trophies, the table and the history all live elsewhere.

## What is needed

- After writing a catch-up's fixtures, delete the owner's fixtures that are older than both the current tier's first match (`tierStartNo`) and the newest `matchday.history.keep` matches, through `assertBulk`, inside the same transaction. A number in the config, not in code.
- Or keep them in a cheaper form (a season summary row) if the history screen is ever to show past seasons.
- Decide first: is there any reason to keep every match (support, analytics, an export a player may ask for)? Account export (`/api/account/export`) includes fixtures today, so pruning shortens a player's export.

## Done when

- A five-year club in the save growth run holds at most a season's fixtures.
- Integration test: catch up several seasons, then check the recent list, a revision of a recent match and the table rebuild still work, and old rows are gone.
