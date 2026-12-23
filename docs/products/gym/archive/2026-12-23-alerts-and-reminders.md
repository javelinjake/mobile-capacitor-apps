# Stage 9 · Rest alerts and reminders with the phone locked

Status: built
Size: large
Summary: An optional alert when rest or a timed set ends with Gym off screen, reminders on chosen training days, and a switch that keeps the screen on during a workout.

## What was built

| Feature | How it works |
| --- | --- |
| Rest and timer alerts | Offered once, in the first rest. The alert says which set or move is next. |
| Training reminders | Settings: pick days and a time. It starts from the plan's own days. No reminder on a day that already has a workout. |
| Keep the screen on | Settings. Holds during a workout and lets go after half an hour with nothing logged. |

Tapping a rest alert opens the workout. Tapping a reminder opens Today.

## Rules

- The phone's permission is asked for when someone turns an alert on, never at launch. If the phone blocks it, the app says so and where to allow it.
- A restored backup can bring alerts switched on to a phone that has never been asked. Settings then shows an Allow alerts button, and the next rest offers them again.
- A new reminder time is saved as it is picked, because Android's Back can close the screen with the field still focused.
- Alerts are rebuilt from the saved workout on every change (`src/lib/workout/alerts.ts`), so adjusting, ending or finishing always moves or removes them.
- The alert is set as soon as rest starts, not when the phone locks. It is taken back just before it is due if Gym is on screen, where the countdown and vibration already cover it.
- Reminders cover the next four weeks and are renewed each time the app opens. Someone who stops opening it stops hearing from it.
- A browser cannot do this, so it is not offered there.

## The exact second

- **Android** may deliver an alert several minutes late. An exact alarm needs a permission this repo strips from every app (`NEVER_SHIPPED` in `tooling/native/lib/build-trapeze-config.ts`), because Google Play limits it to alarm, timer and calendar apps. Settings says so and points to Keep the screen on.
- **iPhone** alerts are scheduled for the exact time, but Focus and silent mode can mute or hide them.

## Native set-up

`@capacitor/local-notifications` and `@capacitor-community/keep-awake` are baseline plugins, so there is no capability to turn on. `minimalNative` only means Gym lists the plugins it calls. `native:configure` and `cap sync` were run. The sync also links the iOS file and share plugins that backup export needs, which the committed iOS project was missing.

## Still open

- Nothing here has been tried on a phone. Check a locked phone, a restart, and permission turned off in the phone's settings.
- A workout timer may qualify for Android's exact alarms. That is a decision for the owner, a Play declaration and a change to shared tooling.
