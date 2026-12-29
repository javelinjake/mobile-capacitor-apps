# Brick Car: review, and whether to move it to Godot

Date: 2026-12-29
Summary: What was there, what was wrong, what was fixed, and why it stays on three.js rather than moving to Godot.

## In short

- The game was complete for a first version: builder, eight challenges, replays, garage, settings, saves. It looked and
  played like a prototype: empty boxes for places, dozens of dots to place a brick, cars that could not break.
- It now has five real-looking places, races, crashes, 17 challenges, 127 parts, and cars made from a photo.
- **Stay on three.js.** The poor look came from missing art and lighting, not from the engine.
- **Not known yet:** how smoothly it runs on a real phone. Nothing here has been on one. That is the first thing to check.

## What was checked and found

| Found | Now |
| --- | --- |
| Dozens of tiny dots covered the car while placing a brick | One piece, one good spot. Touch the car to move it there, nudge with arrows, press Place |
| Choosing a long chassis froze the builder for over 2 seconds | 22 ms |
| 36 parts; slopes and curves drawn as staircases | 127 parts with real shapes |
| Places were empty boxes with flat light | Living room, garage, street, kitchen and garden from real all-round photos, with scanned objects |
| Cars never broke | Every joint has a strength; hard hits and landings pull pieces off |
| One challenge of eight had no motor | 11 with a motor, 6 without, plus free drive in all five places |
| No opponents; jumps of about a metre | Three races with rivals, a gap jump, a ski jump, a crash test and a drop test |
| Slide Corner could not be scored in by any car | A Slide button, and every car can score |
| Cars crept down the ramp during the countdown | Held until Go |
| **Results took up to 14 seconds to appear on the slow test machine.** The scene kept drawing while the screen changed. This was the "known bug" that had a browser test switched off | A third of a second, and the test is back on |
| Rivals parked just past the finish and could block a slower player for good | They keep going round |
| Slower phones had to find a setting to get simpler graphics | The game notices a struggling phone after a few seconds of driving and switches by itself; Settings still decides |
| The iOS and Android projects pointed at a Capacitor version that is no longer installed, and had no privacy manifest | Match the other apps |

## Should it be built in Godot?

No, not now.

**What a move would cost.** Everything would be written again in GDScript or C#: the rules (joints, strength, physics
numbers, scoring, saves, with several hundred tests), the builder, the menus, and the parts of this repo it shares with the
other apps (haptics, settings, native builds, releases). It would also be the only app in the repo that works that way.

**What Godot would give.** A visual level editor, baked lighting, texture streaming, and drawing straight to the phone's
graphics chip instead of through a web view. It is a good engine: [4.8 came out this month](https://www.gamingonlinux.com/2026/12/godot-4-8-is-out-with-built-in-3d-trails-and-texture-streaming-to-save-vram/),
and [new 3D projects have used the Jolt physics engine since 4.6](https://godotengine.org/releases/4.6/).

**Why that is not enough.** What was missing was art, light and things to do. Those are now here, on the current engine,
in the places this review set out to test: indoors, outdoors, races and crashes.

**What would change the answer:**

1. The frame rate on your phone. Reports of 3D in Android web views are mixed, and no fair comparison with Godot was found.
   Turn on *Show frame rate* in Settings. If a mid-range phone cannot hold 30 in the living room race with *Simpler graphics*
   on, the web view is the limit and Godot becomes worth a trial.
2. The game growing into big open worlds, or several players racing live.

If it comes to that, port one place and one car first and compare them on the same phone.

## The photo import: what it can and cannot do

It finds the wheels and the car, cuts it out, and rebuilds the side view in bricks, all on the phone, in under two seconds
here. There is no AI service, no cost and no upload.

- It needs a **side-on** photo. It cannot see the far side or the top, so width is a choice: thin, normal or wide.
- It copies the outline and the colours, not each real brick.
- In poor light a colour can come out wrong. *Colours* changes all of one colour with a tap.
- **It has not been tried on a photo of a real brick car.** The photo sites refused downloads during this work. It was tested
  on game cars photographed in front of real scenes, then tilted, blurred, darkened and tinted. With no help it found the
  wheels in five of six clean pictures and four of six spoiled ones; in the rest the rings have to be dragged into place.

Photo cars were driven through every challenge by script. They finish nearly all of them. Heavy ones (a van, a wide
hatchback) cannot get up the hill climb, which is the sort of thing the challenges are for.

## Still open

- **On a real phone:** frame rate, how the touch controls feel, heat and battery.
- **Numbers.** Great-run times come from scripted driving. They need people.
- **Real photos** of real brick cars, as above.
- **Sound** is still made in code. Real motor, crash and brick sounds would add a lot for little work.
- **App icon** is the one drawn before this work.
- Nothing was run on iOS: there is no Mac in this environment.

## Worth doing next

1. Play the APK for ten minutes and note what feels wrong.
2. Real sounds.
3. A ghost of your best run to race against.
4. Share a car as a code or picture, so friends can crash each other's cars.
