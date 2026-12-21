# Real opponents

Status: proposed
Size: large
Summary: League rivals are generated clubs, the same five for everyone in a tier; use real clubs' saved line-ups instead where there are enough.
Priority: 6

## Why

Every large free football manager leads with real opponents, and "opponents seem simulated" is a recurring review complaint ([report](../research/2026-12-12-gameplay-and-growth/report.md), improvement 3). Jake asked whether the current rivals are real; they are not, and wants to look at doing this.

## What is there today

`generateRivals(tier, config)` in `core/src/league.ts` makes the five rivals of a league: fixed for a tier and the same for every club. Crew Clash and Gauntlet sides are generated too. Crews are the only contact between players, and they are asynchronous.

## What is needed

1. Real clubs' saved line-ups as rivals, matched by rating so strong squads are not punished.
2. Generated sides stay as the fallback for an empty league.
3. The server still decides every result from a seed; the snapshot is stored with the fixture.
4. Later, a friends' league (friend codes, a private league).

Server work: a collection that holds line-up snapshots (`ownedCollection`, no required relation to another user), a migration, and integration tests that one user cannot read another's private data. The fixed five rivals underpin the league table, promotion and the pacing simulation, so design first and re-run the pacing.

## Done when

A club's league rivals are other real clubs wherever there are enough, and the pacing numbers still hold.

## From the 15 December review

Less is new than this proposal assumed: level cups already pick saved line-ups from `lineup_snapshots`
(`api/cms/cup/opponents.ts`), leave out the player's own club and owner ids, and fall back to generated sides, with
integration tests (`cups-real.spec.ts`). Start with one recognisable rival for a league run, its line-up, rating and
name frozen for the fixtures, previews and table, so improving the squad never just draws a stronger rival. Say that
it is a saved team. Cover a thin pool, unsuitable club names, account deletion, privacy and replay consistency. Measure
repeat meetings and promotion rates against the generated league before going further. After the
[full-time summary](2026-12-14-full-time-summary.md). ([review](../research/2026-12-15-main-review/report.md), section 5)
