# Make it last: rebalance for weeks of play, and a tap boost

Status: proposed
Size: medium
Summary: Rebalance upgrades, Moving Day and research so there is a purchase worth making at every check-in for weeks, and add an optional tap boost.
Priority: 2

## Why

The supplied numbers run out. Measured with the same rules ([first playable](2026-12-16-first-playable.md)): every
upgrade in a house is bought in about 17 minutes of play, one night away earns the most blueprints a move can pay (5),
and all research is finished in six days of check-ins. After that, credits pile up with nothing to buy (421,200 a
minute in a late house, against 133,820 for every upgrade there is), and 95 of a player's first 120 check-ins find
nothing to buy. The owner also wants something to do with a tap
while watching, without turning it into a clicker.

## What is there today

The supplied balance, ported unchanged to `apps/skirting-board-gp/core/src/balance.ts`. Upgrades: motor (6, ×1.45, cap
20), sponsor (12, ×1.50, cap 20), track (45, ×1.65, cap 12). Moving Day pays n blueprints for n² × 1,500 × house team
laps (n up to 5); research costs 35 blueprints in all; the blueprint bonus caps at 100. Away time is capped at 24 hours.
`pnpm --filter @ld/skirting-board-gp-core pacing` prints the measurements.

## What is needed

Targets to agree first:

- A purchase worth making at every check-in (four a day of a few minutes) for at least six weeks.
- One night away worth one or two blueprints, not five.
- House 1 still about 20 to 30 minutes for an active player, so the first session ends with a move.

Levers, tried in the pacing script before any change ships: upgrade costs and caps that grow with each house; upgrades
per car as well as for the fleet; a steeper blueprint curve, or blueprints from more than team laps; a larger research
tree with ranks that open later. Every number stays in the config.

The tap boost: tap a car for a short, visible boost on a cooldown, worth no more than about 10% of income, with no
penalty for never tapping. It is a rule in `core` (the boost's start time is stored), so it pays the same whatever the
frame rate.

## Done when

- The pacing report meets the targets for a do-nothing player, a four-check-ins player and an always-on player.
- The owner has replayed the first hour and a day of check-ins on the phone.
