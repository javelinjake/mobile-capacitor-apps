---
"@ld/app-brick-car": patch
---

Fixes from a review of Brick Car:

- Reset works in free drive, putting the car back at the start.
- Pausing during the 3-2-1 countdown holds it, and the countdown starts again when you resume.
- The results screen names the target for a great run ("Great run: 00:03.6 or quicker") and shows scores as whole
  numbers and times as a clock.
- The builder saves your car as you go and before you leave. If the last change could not be saved, it asks before
  leaving without it.
- Results compare with your previous finished run of the same challenge.
- Deleting a car also removes its backups, and asks before deleting.
- Cars, snapshots and settings saved by older versions load again, keeping their names and ids.
- A replay that fails to save no longer leaves a half-saved entry.
- The Ready and Results screens say when a car or result is not on this device any more, instead of loading forever.
- The replay button shows Play again when the replay ends.
- Settings uses the same rows and switches as the other apps. Vibration keeps your earlier choice.
- Dialogs take focus when they open, and Escape closes the ones that can be closed.
- The installed app no longer offers a web update.
