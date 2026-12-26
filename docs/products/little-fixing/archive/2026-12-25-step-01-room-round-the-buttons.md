# Step 1: room round the buttons

Status: built
Size: small
Priority: 2
Summary: Sideways, a thumb that just misses an arrow or A walks you somewhere else. Give the buttons quiet corners, where a near miss counts as the button and anything else does nothing.

From the owner, 25 December 2026: "when using the arrows if you click off a little bit then it goes to that location, we need more dead space around the controls if using them."

## Why it happens

Sideways the buttons float over the village, and everything that was not a button was the village. That was on purpose: `WalkPad.tsx` said "a tap there still lands on the village". Measured in a browser at four screen sizes, and the same on all of them:

| Where the thumb lands | Walks you there |
| --- | --- |
| Inside the square round the four arrows | 47% of it |
| Inside the square round A and B | 61% of it |
| Within 32 points outside either square | all of it |

A tap 10 points to the right of the right arrow set the player walking to another spot every time. Upright has no such problem: the buttons are on the shell.

## What is needed

**Quiet corners.** Sideways, each set of buttons has a corner of the screen to itself: from the buttons out by 32 points, and on to the edges of the screen on the outer side and the bottom. No tap in it ever reaches the village.

- **On the walking side**, a thumb that lands within 24 points of the pad steers, just as if it had landed on it. The pad is the square the arrows or the joystick sit in. `aim` already turns any lean into a direction. Further out it does nothing.
- **On the A and B side**, a thumb that lands within 14 points of a button presses the nearer one. Further out it does nothing. A and B are about 40 points apart, so that goes for the very middle between them too.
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
| Just tap | nothing there | a near miss counts as A or B if there is only open ground behind it, and the rest is still the village |

"Just tap" has no quiet corner because there is no other way to walk. The picture stops at the edge of a place, so whatever is in that corner of the map is under A and B for good. With the corner quiet, a small phone could never tap its way from the allotments to the high street, and the smallest could not get out of the garden. And with large buttons on an iPhone the way out of the allotments is all within 14 points of A, so a person, a door or a thing there comes before a near miss.

The corners grow and shrink with "Button size", and swap sides with "Swap". The 32, 24, 14 and 8 are points on the screen, whatever the size: a thumb does not shrink. In half of a split screen, where the two sets nearly touch, the corners meet half way. There a larger size stops where the two sets would meet, or B and its corner would lie over the arrow beside them.

A near miss gives the same tick as a hit, and the button goes down the same for both.

**A switch in Controls, sideways only: "Tap the village to walk", on or off.** On to begin with. Off, a tap on open ground does nothing and a tap on a person, a door or a thing still walks you to it. It is greyed out, and on, for "Just tap". While somebody is talking, a tap anywhere on the village still moves them on.

## Where

- `lib/layout.ts`: `quietCorners(layout, scale, isSwapped)`, a plain function that gives the two boxes, each in its own buttons' points so that it is drawn, and grows, with them. Tested by itself.
- `features/buttons/QuietCorner.tsx`: a `div` under the buttons that takes the touch and stops it. The buttons stay on top. `WalkPad` and `Pair` each put one first inside themselves, so what lands on it is heard by the same buttons.
- `features/buttons/near.ts`: how near counts, and how far a thumb is from a square or a round button.
- `features/buttons/use-thumb.ts`: `reach` is how far off the pad a thumb can land. It still measures from the middle of the pad.
- `pages/PlayPage.tsx`: works out the corners and hands them over. `features/handheld/Frame.tsx` has only the 8 points round Controls.
- `lib/prefs.ts`: `tapsToWalk`, on when it is missing, and `tapsGround`, which says whether it counts now.
- `features/village/VillageWindow.tsx` passes that on with each tap, and `session.tap` leaves out open ground (`isOpenGround` in `core/src/places/looking.ts`). Its "Try again", for a picture that will not start, lies over the corners: in half of a split screen they are all of the middle.
- `features/buttons/Pair.tsx`: `onMiss` is given only for "Just tap", and says whether a thumb that missed A and B was for the village. `PlayPage` answers it, with `isSomethingAt` from `VillageWindow.tsx`.

## Tests

- A tap 1, 10 and 31 points outside each arrow, and in each of the pad's four corners, never moves you by tapping.
- A thumb 20 points to the right of the right arrow walks right.
- A thumb 10 points off A presses A, and one between A and B presses the nearer.
- With A and B swapped, and at all three sizes, the corners are where the buttons are. However narrow the screen, neither lies over the other set of buttons.
- "Just tap" still walks when you tap the bottom left, or the corner that A and B are in.
- With "Just tap", whichever way you come into a room, every door and every thing in it can be tapped from close by, somewhere you can tap your way to, on the four sizes above, with every size of button on either side. On a phone of 568 by 320, and in half of a split screen, every door and every job. A new room is tested by itself.
- With "Just tap", a near miss of A with the printer behind it goes to the printer, and with the floor behind it is A. While somebody talks or a page is open it is always A or B.
- With the switch off, bare ground does nothing and Pat still gets walked to.
- In a real browser: no near miss starts a walk, and "Try again" can be pressed in half of a split screen.

The rule is in `docs/mobile-ux.md`: buttons that float over something you can tap need a quiet corner.

**What the browser showed.** At the four sizes, for every way of walking, all three sizes of button, and swapped and not (96 ways in all), 47,000 real taps on a grid over both corners and round Controls. None of them set off a walk, except where they are meant to: on the walking side with "Follows thumb" and "Just tap", and beside A and B with "Just tap". With the corners taken away, 17 to 19 of 21 near misses did.

And with "Just tap", the whole village walked by finger alone, from every way into a room to every way out of it: 166 of them, 14 times over, on 568 by 320, 667 by 375, 844 by 390, half of a split screen and 320 by 568 upright. You can always get out. Where the way out is right in front of you and under A, as at the bottom of the allotments with large buttons, it takes a tap a few steps back first. The arrows, the joystick, "Follows thumb" and a keyboard walk straight out of it.

**Not tried:** a real thumb on a real phone.

## Done when

Playing sideways for ten minutes with the arrows, you never once set off somewhere you did not mean to.
