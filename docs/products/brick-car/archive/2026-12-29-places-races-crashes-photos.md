# Brick Car: real places, races, crashes and photo cars

Status: built
Size: large
Summary: Realistic places indoors and out, races and crash tests with slow motion, simpler brick placing, 127 parts, challenges with and without a motor, and cars made from a photo.

## Why

Asked for on 2026-12-28: racing in realistic places, simpler brick placing on a phone, more bricks, importing a photo of a
real car, motor and no-motor challenges, jumps that test how rigid a car is, and crashes in slow motion from several angles.
The review that came with it is in [research/2026-12-29-review-and-engine.md](../research/2026-12-29-review-and-engine.md).

## What was built

- **Placing.** Choosing a part puts it on its best spot. Touching the car moves it to the nearest place it fits; arrows nudge
  it a stud. A piece can also be pulled out of the tray on to the car.
- **Parts.** 127, each with its real shape.
- **Places.** Living room, garage, street, kitchen, garden: photographs all round, with scanned objects to drive among. All
  from Poly Haven, CC0.
- **Challenges.** 11 with a motor and 6 without, plus free drive in each place. Three are races against rivals.
- **Breaking.** `core/src/strength.ts` works out how hard each joint is held from its studs and leverage. Landings and hits pull
  pieces off in clumps. Strength is shown as stars.
- **Film.** The best crash or jump is shown again in slow motion from three cameras. It can be skipped, and Reduced motion
  turns it off.
- **Photo cars.** `app/src/lib/photo` reads the picture; `core/src/photo-car.ts` turns what it read into a sound car.

## How the photo import works

1. Find two level, matching dark rings: the wheels (`first-guess.ts`).
2. Cut the car out by colour, starting from the wheels and the box (`cut-out.ts`, a minimum cut).
3. Lay a grid over it, a stud wide and a brick high, measured from the line between the axles, and name each square's
   nearest brick colour (`squares.ts`).
4. Build it: a one-piece floor, bricks that overlap between rows, slopes where the outline slopes, clear bricks for windows
   (`photo-car.ts`).

Moving a ring or an edge runs it again. It works in a background thread on a 220-pixel copy, and nothing leaves the phone.

## Left out

- Recognising each real brick. It would need an AI service, a photo upload and a cost for each photo.
- Two photos, to get the width as well.
