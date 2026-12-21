# New app playbook

## 1. Create it

```bash
pnpm create:app -- --name "My App"                       # prints a plan
pnpm create:app -- --name "My App" --write               # makes the files and installs
pnpm create:app -- --name "My Game" --kind game --bundle-id uk.co.lewisdigital.mygame --write
```

A game also gets `core` and `art`, a portrait phone-only identity, and a `playtest` web target. The new app is a working copy of the template (sign-in, notes, offline), so it starts green. Replace the example `notes` collection and screens with yours.

**Decide the bundle id first.** It cannot change once the App Store record exists. The scaffold gives a working id.

Copy `docs/products/_template/` to `docs/products/<slug>/` and fill in its README (what the app is, where the code is). Plans, playtests and research for the app go there from the first day; see [product documents](products/README.md).

## 2. Run it

```bash
pnpm db:dev                                  # creates every api's databases, the new app's included
pnpm --filter @ld/api-my-app cms:migrate
pnpm --filter @ld/api-my-app dev
pnpm --filter @ld/app-my-app dev
```

## 3. Make it yours

- `apps/<slug>/app/app.meta.ts`: name, colours, hostname, orientation, tablet, per-environment api addresses, which sign-in methods to offer, the Apple team id and Android signing fingerprints, and which native `capabilities` (push, location, ...) the app uses. The api reads the sign-in list from here too.
- Collections: `apps/<slug>/api/cms/collections/`. Anything with user data uses `ownedCollection`, or `groupCollection` when a group of users shares it. After changing one, run each of these with `pnpm --filter @ld/api-<slug>`: `cms:types`, `cms:importmap`, then `cms:migrate:create <name>`.
- Server-side rules that grant or charge: `defineAction` in `cms/actions/`.
- Theme and fonts: `src/assets/base.css`.
- Screens: follow [mobile UX](mobile-ux.md). The template's notes and settings show each pattern (docked finder with upward suggestions, fixed footer actions, Vibration switch); keep the patterns when you replace them.
- A `pwa` app's `lighthousePaths` in `tooling/apps/apps.config.json` start as the template's pages. When you replace them, list two or three of yours that render with mock data; `pnpm test:tooling` fails on a path the app has no route for.

## 4. Definition of done

`pnpm review`, the app's production build and the api's integration tests. Tag the app's one to three happy paths `@smoke`: CI runs them on every pull request. For a release also: `pnpm lighthouse <app>` for a `pwa` app (local only; CI checks the bundle budget). The full e2e suite is optional and runs locally only, never in CI or a release.

Then on a phone (a playtest APK is enough, see `AGENTS.md`):

- [ ] Every field with suggestions: type on iOS and Android, suggestions stay above the keyboard.
- [ ] Android with 3-button navigation and with gestures: nothing under the system bar.
- [ ] Every list, table and share card with 20 items: nothing overlaps or runs off.
- [ ] Device clock set a day out: every countdown still right.
- [ ] Reduced motion on, and Vibration off in Settings: nothing animates or buzzes that should not.
- [ ] Every destructive action asks first.

The rules behind each are in [mobile UX](mobile-ux.md).

## 5. Add the native apps

```bash
pnpm --filter @ld/app-my-app exec cap add ios
pnpm --filter @ld/app-my-app exec cap add android
APP_ENV=dev pnpm --filter @ld/app-my-app native:configure
```

Before the stores, replace the placeholder logo and icon in `apps/my-app/brand/build.ts` and run `pnpm --filter @ld/app-my-app brand:build` ([logos and icons](brand.md)).

Commit `ios/` and `android/`. See [native apps](native.md) for plugins and capabilities.

## 6. Ship it

- Web and api: [deployment](deployment.md).
- Stores, from a Mac: [native release](native-release.md). `pnpm release:android` and `pnpm release:ios`.
