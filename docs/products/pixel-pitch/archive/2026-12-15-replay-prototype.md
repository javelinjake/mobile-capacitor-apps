# Three playable 2.5D highlights

Status: built
Size: medium
Summary: A standalone viewer shows a first-time goal, a fingertip save and a curling shot off the post, with slow motion and scrubbing.

## Why

The [review](../research/2026-12-15-main-review/report.md) suggested a short highlight after the result. Before committing to that work, we wanted to see if a player could follow the pass, spot the shooter and recognise three different finishes on a phone.

## What we built

Harbour Town and Emberland play three scripted passages of 6.4 seconds each. Each has its own build-up, defending, ball flight and reaction. The viewer can run from the development server or a single offline file. It uses the game's visual style and sounds. It has no club, network or match-state dependency.

[Watch and test the prototype](../reference/replays/prototype.md) for the controls, scene timings, implementation and checks. The [full-time pilot](../changes/2026-12-15-goal-replay-pilot.md) remains a separate proposal. The normal match and the decision to [retire the continuous pitch](2026-12-14-watchable-match.md) are unchanged.
