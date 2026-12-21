# Matchday and club legacy review, 15 December 2026

The baseline was main at dd7dfc43. The [master change](../../changes/2026-12-15-matchday-highlights-and-club-legacy.md) tracks implementation. The [replay reference](../../reference/replays/match-reports.md) covers playback and persistence.

## Findings and verification

- The original 56-fixture revision experiment changed the family of 59 of 146 existing goals, including three changes to or from own goals for the manager's side. The revised regression compares the recorded actions, cast and replay of unchanged goals. The Postgres test now requires exactly one additional goal after a converted penalty.
- Nine of 29 defensive changes originally lost the played save to the report budget. Manager actions now have reserved places alongside goals.
- History pruning previously waited for another result after unpinning. The server and offline game prune immediately. The banked-chance integration test removes a visible report before scoring and verifies appearance and goal totals.
- Replay shot placement previously ignored dribble lanes and keeper decisions. The reconstruction now samples up to five lane changes, uses the last lane for contact, shows a tackle on a failed run and uses the recorded reach on missed saves and successful penalties. This is an illustration. It does not replay individual input timings.
- In a 60 Hz projection sweep, 55 of 486 runs put the ball beyond a four-pixel safety margin before or at impact. The camera now pulls back for deep play. The same 27 families × three variations × two directions × three seeds passed after the change. This checks framing, not pixel occlusion.
- Chromium produced strike and impact sheets for 81 moves and a separate nine-frame Save sheet at 2.28–2.30, 2.81–2.94 and 3.28–3.40 seconds. The ball is visible in the sampled Save frames. Review crowded goalmouth movement in real time on physical devices before release.
- The cup browser test opens an automatic replay, waits for the return to commentary, opens a manual replay, closes it with Escape and skips to full time. Passed under phone, phone-ios and tablet emulation.

## Release checks still open

Check low-end Android and physical iPhone pacing, captions and touch targets. Play a timed Gauntlet attempt and a league match with a pending decision. Check the deployed game config for explicit false values before enabling highlights. New defaults leave explicitly configured switches alone.

Evaluate long-term behaviour with playtest data. The balance run is a sample, not a reason to raise the 99 cap. Check voluntary repeat views separately from auto starts. Record project use and squad changes without names or private identifiers. Weekly picks currently retain twelve winning clips. Sharing uses the native text share sheet or clipboard fallback.

## Follow-up evidence

- All seven phone-emulated Gauntlet journeys passed including Monday settlement, reduced motion, retry and recovery, and automatic progression.
- All six cross-device replay checks passed, including pinning from full time and producing the visual contact sheets.
- The live-data web client and API built. The full Postgres run passed 333 tests. Subsequent focused tests also checked weekly voting, line-up templates and a pruned report amended by a banked chance. The repository review passed all 144 tasks including 739 core and 159 client tests.
- [The expanded economy sample](../../reference/pacing/legacy-distribution-v13.md) documents the cost of faster squad development and the remaining limits on interpretation.
