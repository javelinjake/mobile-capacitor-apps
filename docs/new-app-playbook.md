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

## Add an edition

A second sport (or region) of a product that already has shared `core`, `client` and `server` packages. For Undisclosed Fee it is one command:

```bash
pnpm create:edition --sport cricket --accent "#7FDBFF" --write
```

Without `--write` it prints the plan. It makes `apps/undisclosed-fee-<sport>/{app,api,brand,content}` from the rugby edition (every shared file is rugby's with the sport's names), the edition's words (`core/src/editions/<sport>.ts`, rugby's renamed, with neutral topics), placeholder questions and a smoke e2e. It registers the sport in the client's `SPORTS`, core's exports and `all-editions.ts`, `tooling/apps/apps.config.json` and `init-databases.sql`; then installs, draws the brand, and writes the first migration, the Payload types and import map, and the iOS and Android projects (`--skip-native` to leave them). It ends by saying how to create its databases. `--glyph` takes the ball as SVG path data or an .svg file; `--rotate=-30` turns it. The accent must be light enough for the logo's ink and not another sport's.

The new sport plays at once, on made-up people. Then:

1. **Words and topics.** `apps/undisclosed-fee/core/src/editions/<sport>.ts`: roles, topics, and every word that differs (band labels, miss jokes, story lines, push bodies, welcome copy). Numbers come from `editions/base.ts` unless the sport needs its own. Each role has a `singular` ("team boss") for sentences, and `sayWhole` when its answers are not people (teams, circuits), so story cards say "Red Bull", not "Bull". A one-word alias is how a person is said when two answers would otherwise share a surname. Changing the roles changes the api's enums: run `cms:migrate:create` and `cms:types` again.
2. **Questions.** Replace `content/data/*.json` (the `ContentBundle` format) by hand, or with a generator as motorsport does (`apps/undisclosed-fee-motorsport/content/generator`). Every question lists its sources. Rotate at least five matchdays: a missed day can be played late only once its questions are not today's again. `pnpm pipeline <sport> run` loads them into the sport's pipeline database, `pnpm studio <sport>` reviews and schedules them, and `pnpm pipeline <sport> export` writes what `cms:import` loads. The plug-in is `content/pipeline/pack.ts`; a sport with its own fact sources and templates follows football's (`apps/undisclosed-fee/pipeline/src/packs/football`).
3. **Ball.** Draw it in `SPORTS` (`client/src/config/sport.ts`), then `brand:build`.
4. **Before launch.** `app.meta.ts` (api addresses, sign-in methods), store notes, the Vercel projects ([deployment](deployment.md)), and section 5 above for the stores.
5. **Prove it.** `pnpm review`, `pnpm test:tooling`, the new api's `cms:migrate` on an empty database and `test:integration`, the app's build and e2e.

A change to a file every edition shares goes into all of them: `tooling/editions/lib/drift.spec.ts` fails otherwise. Rugby is the edition new ones are made from, so keep it the plainest.
