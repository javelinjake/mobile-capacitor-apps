# Notification icon, and alerts for a finished build, training and the new Gauntlet week

Status: built
Size: small
Summary: Android shows no game icon in the top bar, and three alerts that matter are not scheduled yet.

## Why

Jake wants the notification icon in the top bar to be the game's logo, and asked for notifications to be checked properly. They work well today, but nothing tells the player a build or a training session has finished, or that a new Gauntlet week has started.

## The icon

None is set: `android/app/src/main/res` holds no notification drawable and `capacitor.config.ts` (via `createCapacitorConfig`) sets no `LocalNotifications` icon. Android only allows a one-colour silhouette as the small top-bar icon, so the full-colour logo cannot go there. Plan: a white silhouette of the logo, tinted with the game's colour, with the full logo as the large picture inside the notification. iOS already shows the app icon.

Icons are drawn by `apps/<slug>/brand/build.ts` through `tooling/brand` (`AGENTS.md`), so the silhouette is a new output of the brand build, never a hand-made file. The small icon and colour are set where `@ld/native` schedules (`packages/native/src/local-notifications.ts`), so every app gets them; fold it into the template and `docs/mobile-ux.md`.

## The alerts

What exists (`app/src/features/game/lib/notification-plans.ts`, scheduled by `components/NotificationScheduler.tsx`): shelf full, full time, trays full, Big Chances, challenge, kick-off, streak, comeback, cup tie, Super Computer and Clash. Missing: a finished stand or building, finished training, the new Gauntlet week. Add each to `notification-plans.ts`, to the list of alert types in settings, and to the screen each one opens.

Remote push from the server (crew news while the app is closed) is still switched off; the research puts opt-in for games at about 20 to 28%, so local alerts carry most of the weight.

## Done when

The top bar shows the logo silhouette on Android, the three new alerts fire on the playtest clock, and tapping each opens the right screen.

## What was built (15 December 2026)

- Before this, every alert showed Android's grey "i" (`ic_dialog_info`): the local notifications plugin falls back to it when no `smallIcon` is set.
- `tooling/brand`: `buildBrand` draws `notification-96.png`, a white silhouette of `notificationIcon` (or the icon's own art), and installs it into Android as `drawable-<density>/ic_stat_notify.png`. Helpers: `withoutColours` (pixel art) and `letterTileIcon({ cutOut: true })`.
- `@ld/config-capacitor` sets `LocalNotifications.smallIcon` to `ic_stat_notify` for every app, plus `iconColor` from a new `notificationColor` option. Pixel Pitch uses the crest's pink (`#ff4f79`); the theme's yellow would not read on a light shade.
- Pixel Pitch's icon is the crest with the ball cut out. The template's is its tile with the letter cut out, so a new app starts with one. Muddle Club and Undisclosed Fee get theirs (their own art as a silhouette) at their next `brand:build`.
- Alerts, in `groundsPlans` (`notification-plans.ts`): a build finishing (id 16, opens the stadium), the next training session ending (17, one alert for every session ending then, opens the grounds tab), and next week's Gauntlet theme at midday on its first day (18, once the club's tier plays it). Each has a switch in Settings, and they start on.
- Push (no app has it on) also needs the Firebase manifest entry; `docs/brand.md` says so.
- Rules added to `docs/mobile-ux.md` and `docs/brand.md`. Tests: `tooling/brand` (silhouette, drawables, cut-out), `app/tests/unit/grounds-alerts.spec.ts`.
- Not checked on a phone yet: the next playtest APK carries it.

## After the 15 December review

- Built: a build and a training session finishing within 15 minutes, both switched on, make one alert
  (`combineGroundsAlerts`).
- Left from the [review](../research/2026-12-15-main-review/report.md): a morning reminder for the UK reset, and checking on both phones that an alert is
  cancelled once collected, respects a switch turned off, shows on a locked phone, and opens the right screen from a
  cold start.
