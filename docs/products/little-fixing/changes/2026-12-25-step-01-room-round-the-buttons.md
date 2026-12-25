# Step 1: room round the buttons

Status: proposed
Size: small
Priority: 2
Summary: Sideways, a thumb that just misses an arrow or A walks you somewhere else. Give the buttons quiet corners, where a near miss counts as the button and anything else does nothing.

From the owner, 25 December 2026: "when using the arrows if you click off a little bit then it goes to that location, we need more dead space around the controls if using them."

## Why it happens

Sideways the buttons float over the village, and everything that is not a button is the village. That was on purpose: `WalkPad.tsx` says "a tap there still lands on the village". Measured in a browser at four screen sizes, and the same on all of them:

| Where the thumb lands | Walks you there |
| --- | --- |
| Inside the square round the four arrows | 47% of it |
| Inside the square round A and B | 61% of it |
| Within 32 points outside either square | all of it |

A tap 10 points to the right of the right arrow set the player walking to another spot every time. Upright has no such problem: the buttons are on the shell.

## What is needed

**Quiet corners.** Sideways, each set of buttons has a corner of the screen to itself: from the buttons out by 32 points, and on to the edges of the screen on the outer side and the bottom. No tap in it ever reaches the village.

- **On the walking side**, a thumb that lands within 24 points of the pad steers, just as if it had landed on it. `aim` already turns any lean into a direction. Further out it does nothing.
- **On the A and B side**, a thumb that lands within 14 points of a button presses the nearer one. Further out it does nothing.
- **Round the Controls button**, 8 points that do nothing.
- A thumb already steering can slide anywhere and keep steering, as now.

What that leaves for tapping the village, from the same measurements:

| Screen | Clear between the corners | Share of the screen that is quiet |
| --- | --- | --- |
| Small phone, 667 by 375 | 219 points | 39% |
| iPhone, 844 by 390 | 336 points | 33% |
| Large phone, 932 by 430 | 424 points | 27% |
| Tablet, 1180 by 820 | 672 points | 11% |

**By way of walking:**

| "How you walk" | Walking side | A and B side |
| --- | --- | --- |
| Arrows, Joystick | quiet corner | quiet corner |
| Follows thumb | as now: the whole zone is the pad, and a still tap goes through | quiet corner |
| Just tap | nothing there | quiet corner |

The corners grow and shrink with "Button size", and swap sides with "Swap".

**A switch in Controls, sideways only: "Tap the village to walk", on or off.** On to begin with. Off, a tap on open ground does nothing and a tap on a person, a door or a thing still walks you to it. It is greyed out for "Just tap".

## Where

- `lib/layout.ts`: `quietCorners(layout, scale, isSwapped)`, a plain function that gives the two boxes. Tested by itself.
- `features/buttons/QuietCorner.tsx`: a `div` under the buttons that takes the touch and stops it. The buttons stay on top.
- `features/buttons/use-thumb.ts`: starts from the corner's box, and measures from the middle of the pad.
- `features/handheld/Frame.tsx`: puts a corner behind the pad and behind A and B in `Overlay`.
- `features/village/VillageWindow.tsx`: `tapAt` asks whether bare ground counts.
- `lib/prefs.ts`: `tapsToWalk`, on when it is missing.

## Tests

- A tap 1, 10 and 31 points outside each arrow, and in each of the pad's four corners, never moves you by tapping.
- A thumb 20 points to the right of the right arrow walks right.
- A thumb 10 points off A presses A, and one between A and B presses the nearer.
- With A and B swapped, and at all three sizes, the corners are where the buttons are.
- "Just tap" still walks when you tap the bottom left.
- With the switch off, bare ground does nothing and Pat still gets walked to.
- In a real browser, at the four sizes above: no spot in either corner starts a walk.

Add the rule to `docs/mobile-ux.md`: buttons that float over something you can tap need a quiet corner.

## Done when

Playing sideways for ten minutes with the arrows, you never once set off somewhere you did not mean to.
