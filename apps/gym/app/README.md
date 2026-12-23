# Gym

The [build plan](../../../docs/products/gym/changes/2026-12-19-build-plan.md) starts from this offline React and Capacitor client. The working name and bundle ID are provisional. Quick log saves an active workout, completed history, custom exercises, training settings, saved workouts, programmes and finder answers in local IndexedDB. No account, API, external database or environment file is needed. The original barbell design preview is still available at `/preview`.

From the monorepo root with dependencies installed, run `pnpm --filter @ld/app-gym dev`. Open the URL printed by Vite. A new browser shows three cards and three switches first (skip them; Settings → How Gym works shows the cards again). Start empty workout, select Bench press, enter 40 kg and log eight reps. Reload Today, resume or edit the logged set. Next set and Add exercise continue the draft. Finish a workout, review or correct its History, save reusable targets and repeat them, or repeat any past session from History. Programmes builds your own plan with Up next on Today and suggested weights; Library sets up one of seven draft programmes; Find a workout ranks workouts from a few answers. Settings → Backup and export saves or restores a JSON backup (backups from version 2 on still restore) and exports history as CSV. Rest uses a stored local deadline and a timed set a stored start, so neither stops when the phone locks. Vibration needs the app open; on a phone, an optional alert covers a locked screen (Android may deliver it a few minutes late). Clearing app/site data can remove this local log.

| Check | Command from the root |
| --- | --- |
| Web app and offline shell | `pnpm --filter @ld/app-gym build` then `pnpm --filter @ld/app-gym preview` |
| Development web bundle for iOS and Android | `APP_ENV=dev pnpm --filter @ld/app-gym build:native` |
| Copy that bundle into the development projects | `APP_ENV=dev pnpm --filter @ld/app-gym exec cap sync` |
| Unit and component tests | `pnpm --filter @ld/app-gym test:unit` |
| Phone smoke journey | `pnpm --filter @ld/app-gym test:e2e:smoke` |
| Android phone, iPhone and tablet browser tests | `pnpm --filter @ld/app-gym test:e2e` |
| Production offline reopen (local only) | `GYM_E2E_PRODUCTION=1 pnpm --filter @ld/app-gym test:e2e --project=phone` |
| Regenerate artwork | `pnpm --filter @ld/app-gym brand:build` |

Both builds write to `dist`. Run the native build immediately before syncing. The checked-in project configuration uses `uk.co.lewisdigital.gym.dev`. See [native release](../../../docs/native-release.md) before making store builds.

## Android playtest APK

From a normal developer terminal at the repository root, run:

```bash
bash apps/gym/app/scripts/build-playtest.sh
```

This builds the development bundle, syncs Android, runs `assembleDebug` and copies the resulting APK to `playtest/gym-playtest.apk`. If exactly one Google Drive desktop "My Drive" folder is available it also copies the APK to its Playtest APKs folder. It uses the developer's usual debug signing key, never a release keystore. Install using `adb install -r playtest/gym-playtest.apk` or from Google Drive on the phone.
