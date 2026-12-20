# Blueprint design notes

The five supplied PNGs show a 390 × 844 layout at double resolution. The [original brief](2026-12-19-product-spec.md#screens) links to the design canvas. The following measurements are starting points for the layout, in CSS pixels. Keep type and controls usable when the viewport or text size changes.

## What makes it feel like a drawing

- Warm off-white squared paper, fine 16 px lines and a stronger line every 80 px. Use solid paper behind text in panels. The grid should recede when reading a number.
- A 20 px side margin, square corners, hairline borders, dashed row dividers and two opposing registration marks outside each important panel. Keep marks clear of focus rings.
- A short heavy heading around 27 px pairs an ink statement with a rust next step. Technical labels use tracked monospaced capitals around 12 px. Keep exercise names in sentence case and units next to numbers. The base uses bundled Work Sans and a system monospace as a starting point.
- Yellow identifies the current task, orange means rest and ink with diagonal hatching means done. Pair each with words or counts. The pale peach row shows where to look first.
- The main action is a full-width rust button, white text, two black corner marks and a short verb. Keep it in the fixed footer. Secondary controls have a clear 44 px target. On short phones, scroll the body and keep the action clear of the keyboard.
- Use measurement marks only for real information. A drawing always has a text equivalent. If a session has no estimate, omit the time scale. Show actual elapsed time on completion.

## Screen references

| Supplied design | Keep | Adapt for the real session |
| --- | --- | --- |
| Flow 1 · Today | Context strip, two-part heading, ordered list, first row highlighted, proportional timeline and one start button | Empty, saved, scheduled and resumable states. A brand-new user gets Start empty workout. The demo never becomes real history. |
| Flow 2 · Log a set | Exercise and set position, load and rep target, optional dimensioned bar, rep ruler with minus and plus, Change and Log set | Hide equipment controls for reps-only moves. Label the total and both sides. The current preview is a fixed 20 kg bar with one 10 kg plate per side. |
| Flow 3 · Rest | Large remaining time, elapsed fill, hatched remaining part, ±15 s, last result and next set | The illustration shows 54 s left of 90 s, so the elapsed portion is 40%. Allow an early start and a clear ready state. Avoid reading every second to a screen reader. |
| Flow 4 · Move done | Hatched set results, a comparison, next move and a short equipment change | Allow extra sets and edits. Stack or wrap additional results instead of squeezing them into three columns. Hide comparisons without comparable history. |
| Flow 5 · Finished | Session strip, actual reps and loads, time, one meaningful comparison, optional note and Finish | Show mixed loads per set. Offer Save as a workout separately. Only mention the next day when a schedule exists. |

The sample adds up to **1,670 kg** of external load. Bench press contributes (8 + 8 + 7) × 40 = 920 kg and overhead press contributes 30 × 25 = 750 kg. Count unweighted push-ups and dips as reps here. Keep any future estimated bodyweight work separate. The 45-minute plan and 44-minute result are deliberately different.

## Reuse in the other nine screens

Use the same strip for one decision at a time. The picker starts with recents and favourites. The session editor is an ordered drawing with explicit move controls. History reuses the finished sheet. Settings groups bars, plates, rest and feedback. The builder and schedule use editable day sheets. Library details and setup share a first-week preview. Finder opens with saved answers and leads to a simple ranked list.

Keep the DaisyUI theme and drawing styles in `apps/gym/app/src/assets/`. Use the shared shell, settings rows, dialogs, pickers and press feedback. A generally useful new control belongs in the shared package with tests and a playground example. Keep workout labels, bar drawings and session rules here in Gym.
