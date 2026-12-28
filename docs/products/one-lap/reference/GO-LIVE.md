# Going live, and the next season

Summary: What has to be set up before One Lap can go live, how to turn on messages, and how to make a season’s tracks and more levels.

## The next season: before 1 March 2027

Only Winter 2026 (1 December 2026 to 28 February 2027) has tracks. **Without a spring season, the app has no track to
offer on 1 March.** It says so on the home screen rather than breaking, but there is nothing to drive.

```bash
pnpm --filter @ld/one-lap-content make:season spring-2027
```

1. It makes the tracks, checks each one with three robot drivers, and draws all 92 maps on one sheet in
   `apps/one-lap/content/data/`.
2. Look at the sheet and name each day in `content/names/spring-2027.json` (winter’s shows the shape). Give a day another
   `seed` there if you do not like its track. Run it again.
3. Add the season to `SEASONS_MADE` in `content/src/index.ts`. The next deploy of the api loads it.

A track somebody has already raced is never changed: the load refuses, and so does the build.

Then sell it: add the product and the entitlement below for the new season.

## More levels, and the star times

There are 50 levels, in five cups of ten (`CUPS` in `core/src/levels/cups.ts`). They come from a different range of
numbers from the seasons, so none is ever a day’s track too.

```bash
pnpm --filter @ld/one-lap-content make:levels
```

To add a cup, add it to the end of `CUPS`, with ten names in `content/names/levels.json`, and run that. The ones there
already come out the same. A level nobody has driven can still be changed; one that somebody has cannot.

**Settle the star times before anybody outside the test group plays.** `STAR_TIMES` in `core/src/stars/star-times.ts` is a
guess from robot drivers: 1.5, 1.25 and 1.05 times the quick robot’s lap. Stars are worked out from times each time they
are shown, and never stored, so changing those three numbers changes how many stars everybody has.

## The server

The steps are in [deployment](../../../deployment.md) and [provisioning](../../../provisioning.md). For One Lap:

- `EMAIL_DELIVERY_MODE` and Resend are needed only for the administrator’s password reset. Players have no email.
- The first deploy needs `PAYLOAD_ADMIN_EMAIL` and `PAYLOAD_ADMIN_PASSWORD`. Without an administrator the build stops,
  because the first guest would become one.
- `CRON_SECRET` runs two jobs: the daily clean-up, and `race-tick` every ten minutes, which closes the week and sends the
  “two hours left” and Monday messages. Every ten minutes needs a paid Vercel plan.
- It is marked as a playtest in `tooling/apps/apps.config.json` (`deployable: false`). Change that when the web version
  may be public.

## The season purchase

| Where | What |
| --- | --- |
| App Store Connect and Play Console | A one-off product, `onelap_season_winter_2026`, £3.99. Not a subscription. On Apple’s side a non-consumable |
| RevenueCat | An entitlement called `winter-2026`, with that product attached |
| RevenueCat, Restore behaviour | **Transfer to new App User ID.** Players have no email, so this is how a season follows them to a new phone |
| RevenueCat, webhook | `https://<api>/api/purchases/revenuecat`, with `REVENUECAT_WEBHOOK_SECRET` as the Authorization header |
| The app’s build | `VITE_REVENUECAT_IOS_KEY` and `VITE_REVENUECAT_ANDROID_KEY`. Without the one for a phone, seasons are not on sale there |

Each later season is another product and another entitlement, named the same way.

## Messages

The three messages are written, the server sends them and Settings has a switch for each, but phones cannot receive them
yet. Until they can, the app does not show the switches. To turn them on, follow “Push” in
[native release](../../../native-release.md): the Firebase files in `apps/one-lap/app/firebase/<env>/`, then

1. `capabilities.push: true` in `apps/one-lap/app/app.meta.ts`
2. `"@capacitor-firebase/messaging": "catalog:"` in `apps/one-lap/app/package.json`, and `pnpm install`
3. `APP_ENV=dev pnpm --filter @ld/app-one-lap native:configure`, then `cap sync`

## Links

A lap’s link and a group’s link open the browser version until `hostname` is set in `app.meta.ts`. After that they open
the app on a phone that has it.
