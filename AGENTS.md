# Lewis Digital Monorepo Rules

This is a pnpm + Turborepo monorepo of mobile apps and shared packages. Each product is a folder `apps/<slug>/` with a React + Capacitor client (`app`), a Payload + Better Auth backend (`api`), its logo and icons (`brand`), and for games a pure rules package (`core`). Some have more: written content (`content`) or a realtime room server (`room`, Muddle Club in `apps/roomsnug`). An app that keeps everything on the device (Brick Car) has no `api`. Clients run as offline-capable PWAs and ship to the App Store and Google Play via Capacitor. The backend deploys to Vercel.

Default to app-local changes for product code. UI components and features another app could use (a countdown, a ranked list, notification preferences, invite codes) go in a shared package instead, themed by tokens rather than colours, with tests and a page in the playground (`apps/playground`). Adapting something from another app means lifting it into the shared package, not copying it into yours: in the same change, switch the app it came from to the shared one and delete its copy. A file that would be identical in two apps belongs in a shared package.

Files inside packages/* are live shared code.

Apps own features, routes, pages, tab definitions, `app.meta.ts`, themes, which mutations are queued, push handling, deep links, collections, game rules and product copy.

Shared packages own reusable UI, utilities, React hooks, Capacitor wrappers, the mutation outbox, service worker registration, the backend factory (`@ld/backend`), the api client, telemetry and the game kit.

## Before you say work is done

Run `pnpm review`, and the build of any app you touched. For an api, run its integration tests (`pnpm db:dev`, then `pnpm --filter <api> test:integration`). If you touched `tooling/`, also run `pnpm test:tooling`. Say so if something was not run. Never commit secrets or a real env file (`.env`, `.env.local`, `.env.*.local`); the committed `.env.example` files hold only placeholders and public values. Do not push, tag or deploy unless asked.

Keep every source file under 500 lines (the architecture check fails it). Split by concern well before then.

`README.md` describes what is on `main`. A change that alters what it says (a new or renamed product, a new shared package or tool command, test counts, how CI runs) updates it in the same change.

## End-to-end tests and Lighthouse

CI is kept to what must block a merge, and must stay quick. The only browser test it runs is each app's smoke test (`test:e2e:smoke`): the one to three happy paths tagged `@smoke`, on the Android phone in Chromium, no retries, stopping at the first failure, three minutes at most. `createPlaywrightConfig` holds CI to that whatever the command asks for. Keep `@smoke` to journeys a player cannot do without, each a few seconds; a new app tags its own (the template has one).

The full suite (every test, on iPhone and tablet too) and Lighthouse run on a developer's machine only. No workflow, deploy or release step, for staging or prod, runs them or waits on them. The architecture check fails a workflow that runs anything but the smoke test, or Lighthouse.

When the smoke test fails, run the app's full suite locally (`pnpm --filter <app> test:e2e`) before pushing again. Otherwise the full suite is optional and not part of `pnpm review` or of done: run it when asked, or when a change touches a journey it covers, and say whether it was run. Before a release of a `pwa` app, run `pnpm lighthouse <app>`.

## Client rules

DaisyUI is the only UI layer. Do not build a second component kit.

TanStack Query is server state. Zustand is session status and UI state. Zustand must not persist credentials.

The outbox is the only durable write queue. Do not also persist TanStack mutations. A feature that needs offline writes uses it; an online-only game does not.

@ld/native is the only package that imports Capacitor plugins (including notifications, social sign-in, purchases and push). App `package.json` files still declare those plugins so `cap sync` can see them. The one exception is `@ld/telemetry`, which may import the Sentry Capacitor SDK. A plugin that needs a permission, an entitlement or a config file is opt-in: the app turns on its `capabilities` entry in `app.meta.ts` and declares the plugin. To add a plugin, follow docs/native.md ("Adding a new plugin").

Do not read `navigator.onLine` or register service workers in apps.

Do not store auth tokens in Preferences or `localStorage`. Web auth uses the session cookie through the `/api` rewrite. Native auth keeps the session token in the credential adapter (Keychain / Keystore).

Anything starting `VITE_` ships to every user. Never put a secret in one. Public SDK keys (RevenueCat, PostHog, Sentry DSN) are fine.

Import direction is pages/routes → features → shared packages. A feature never imports another feature by a relative path. `src/app` may register feature outbox handlers, and features may use what `src/app` exposes for them (the outbox, session data). A client may only `import type` from its own api package, and never imports `payload` or `@ld/backend`.

Every screen must render with cached data, a pending state, or an empty state. Do not block the UI on being online.

The service worker caches the app shell only. It must never cache `/api` responses: they belong to one user and a URL-keyed cache is shared by everyone on the device.

Ask "who am I" with the api client's `getSession()` (Better Auth). Payload's `/users/me` returns 500 for a bearer token. Better Auth ids are strings; Payload ids are numbers; convert at every boundary (`toPayloadId`).

A write names what it answers (the question, day or offer the player was shown), taken from the same response that showed it, never from a separate query that may have moved on. A control locked while a write is sent comes back if the write is not confirmed.

An app's logo, icons, favicons, store images and launch screens are drawn by `apps/<slug>/brand/build.ts` through `tooling/brand` (`pnpm --filter <app> brand:build`). Do not hand-make or hand-edit those files, or list icons in `vite.config.ts` or `index.html`: `@ld/config-vite` picks them up. See `docs/brand.md`.

## Mobile UX

Read `docs/mobile-ux.md` before building or changing a screen. Every rule there came from a bug found on a phone, and the template already follows them. The ones broken most often:

- Use the shell and `--safe-*` for insets, never `env(safe-area-inset-*)` or `100vh`. Screen actions go in a `ScreenFooter`.
- A field with suggestions is docked at the bottom with `Combobox placement="above"`. Sheets and screens end at the keyboard.
- Anything time-based on screen uses the server's clock: `useServerNow(serverTime, interval, dataUpdatedAt)`, so the offset is measured when the response arrived, not when a cached copy renders. Never `Date.now()` or `new Date()`.
- Vibrate through the app's haptics preference, never `impact()` directly. Destructive actions confirm with `ConfirmDialog`.
- Nothing in a grid or list may resize when content arrives later. Design for 20 members.

When a playtest finds a base-level problem, fix it in the shared package, wire it into `apps/template`, and add the rule to `docs/mobile-ux.md`, so the next app starts with it solved. The `playtest-feedback` skill does this.

## Backend rules

Every collection that holds user data is declared with `ownedCollection(...)`. It adds the owner, owner-scoped access and the idempotent create. Data a group of users shares (a team, a crew) is declared with `groupCollection(...)`: its members read it, only actions write it, and memberships live in an owned collection with `writes: 'server'`. A collection with no user data is marked `// architecture: public-data`. The architecture check fails otherwise.

A relationship to another user or to their rows is never `required`: deleting that user sets it to null, and `NOT NULL` makes their account deletion fail. Where people share things, pass `onOwnerLeaving` to `createAppBackend` (hand on an admin role, close an empty group) and test deleting an account that is in someone else's group.

Anything that grants, charges or rolls (a reward, a pack, a purchase effect) is a `defineAction`: authenticated, idempotent on an `Idempotency-Key`, rate limited (`rateLimit`), in one transaction. The server decides; the client asks. Check a rule again when it is used, not only when the thing was created (a deadline, a place in a group, an entry's eligibility).

Inside an action a thrown error undoes every write. To refuse and still record something, return a 4xx body instead of throwing. A failed SQL statement aborts the transaction even when caught, so check or lock first rather than catch a unique violation. Bulk `update`/`delete` with `where` do not throw for a failed document: pass the result to `assertBulk`. Pushes, emails and other outside calls go in `ctx.afterCommit`, never inside the transaction.

The server owns time. Store timestamps, never counters, and compute elapsed time from the server clock. Never trust a time sent by the client.

Action paths must not start with a collection or global slug (Payload would never route them). Use `/actions/...` or a feature prefix like `/game/...`.

Use `access.read`/`update` that returns a `where` constraint on the caller's own id. Never build one from the requested id (`selfOrAdmin` once did, and let any member read any user).

Run the api integration tests against a real Postgres. They are the proof that one user cannot reach another's data.

## Games

Game rules live in `core`: pure functions of `(state, config, now, seed)`, deterministic (`@ld/utils/random/rng`, no `Math.random` or `Date.now`), with no React, Capacitor or Payload. The app uses them for previews and the api for outcomes, so the numbers always match. Every number lives in the config, never in code.

The random source and the clock are required arguments, never defaults. Sort a list by id before a seeded draw, so the draw does not depend on database order. Store what a player was shown or offered, and check a claim against that. A tick that changes nothing returns the same state object, so nothing re-renders or re-sends.

## Versions and changelogs

Each app's version is `version` in `apps/<slug>/app/package.json`; the api and core have none of their own. Every change a player would notice comes with a changeset in the same commit: a file in `.changeset/` naming the app package (`"@ld/app-<slug>": patch | minor | major`) and one sentence on what changed for the player. Patch is a fix, minor is something new, major is a big change or a redesign. Tests, tooling and invisible refactors need none.

Never edit `version` or `CHANGELOG.md` by hand; `pnpm changeset version` does both at release time. When asked to prepare a release, run it, then write `store-notes/<version>.md`: a few short plain lines for players, at most 500 characters (rules in each app's `store-notes/README.md`). Never change the store notes or changelog entry of a version that is in a store. Tag releases (`pnpm changeset tag`) only when asked. See "Versions and changelogs" in `docs/native-release.md`.

## Product documents

Plans, specs, playtest notes, reviews, research and handovers live in `docs/products/<app>/` (or `platform/` for the starter and anything across apps), never loose in the repo root or only in chat. The layout and the life of a change (proposed, agreed, building, built or dropped) are in `docs/products/README.md`.

- Write a proposal as `changes/YYYY-MM-DD-name.md` with `Status`, `Size` and `Summary` lines, and set `Status` as the work moves. When it is built or dropped, `git mv` it to `archive/`; notes on how a built system works go in `reference/`.
- Playtest notes go in `playtests/YYYY-MM-DD.md`. A research run's report and notes go in `research/YYYY-MM-DD-name/` straight after it finishes (the deep-research skill writes to `reports/` and `research_notes/`; leave nothing there).
- Do it in the same commit as the work, then run `pnpm docs:index`. `pnpm review` fails on a stale index or a malformed change file.

## Editions

One product can ship as more than one store app: Undisclosed Fee is a football app (`apps/undisclosed-fee`), a rugby app (`apps/undisclosed-fee-rugby`) and a motorsport app (`apps/undisclosed-fee-motorsport`). The game is written once, in packages beside the first edition: `core` (rules, and one `editions/<sport>.ts` per edition holding every sport-flavoured word and topic), `client` (screens, features, hooks, the mock) and `server` (collections, actions, timed jobs, the integration tests).

An edition's folder holds only what differs: `app` (`app.meta.ts`, theme, `main.tsx` calling `startClient`, native projects, store notes), `api` (`payload.config.ts` calling `quizServer`, its own database and migrations), `brand` and `content`. Each edition has its own accounts and leagues.

Never copy a screen, action or collection into an edition's folder. A change to the game goes in the shared package and must work for every edition; a word that differs by sport goes in `EditionCopy`, a number in the config. A screen must not name a sport, a role ("manager") or the app: read them from the edition and `app.meta`. Core's tests run over every edition; the server's integration tests run once per api.

The architecture check treats `client` as an app (feature isolation, no `navigator.onLine`, Capacitor only through `@ld/native`) and `server` as an api (`ownedCollection`).

Add an edition with `pnpm create:edition --sport <id> --accent <#rrggbb> --write`, then fill in its words, questions and ball (see "Add an edition" in `docs/new-app-playbook.md`). Do not copy an edition folder by hand. The files every edition shares are rugby's with the sport's names, and a tooling test (`tooling/editions/lib/drift.spec.ts`) fails when one drifts: a fix to a shared file goes into every edition in the same change.

Questions are made and checked by one question pipeline and Studio (`apps/undisclosed-fee/{pipeline,studio}`), which know no sport. Each sport is a plug-in (`SportPack`): football's is `pipeline/src/packs/football`, every other sport's is its `content/pipeline/pack.ts`. Sport-specific sources, templates, words and rules go in the plug-in, never in the engine. Run them with `pnpm pipeline <sport> <command>` and `pnpm studio <sport>`; each sport keeps its database in its own `.data/`, which is never committed.

## Test APKs

When asked for an APK to test on an Android device, build the offline playtest build and copy it to `playtest/<slug>-playtest.apk` at the repo root of the main checkout, overwriting the last one. That folder and `*.apk` are git-ignored. Never commit an APK, and never `git add -f` one.

Build from the branch that has the app's newest work, not whichever branch is checked out. Check first (`git log --oneline --all -- apps/<slug>`, `git worktree list`): an app's latest code is often on its own feature branch in a worktree under `.claude/worktrees/`. Build there and copy the APK back. Say which branch and commit it was built from.

The playtest build is `APP_ENV=dev`, mock data, `assembleDebug`. It runs on the phone with no server and is signed with the local debug key. Do not make a release or signed build, and do not touch keystores, unless asked.

```bash
APP_ENV=dev VITE_DATA_MODE=mock VITE_ALLOW_MOCK_BUILD=1 VITE_MOCK_PERSIST=1 pnpm --filter @ld/app-<slug> build:native
APP_ENV=dev pnpm --filter @ld/app-<slug> exec cap sync android
cd apps/<slug>/app/android && ANDROID_HOME=~/Library/Android/sdk JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleDebug
cp app/build/outputs/apk/debug/app-debug.apk <main checkout>/playtest/<slug>-playtest.apk
```

`VITE_MOCK_PERSIST=1` keeps the save on the device between launches and turns on the playtest tools in Settings, in an app that supports it (Pixel Pitch does; see "Offline playtest build" in `docs/native-release.md`). An app with no backend (Brick Car) needs neither it nor `VITE_DATA_MODE`. A fresh worktree has no `android/local.properties`, hence `ANDROID_HOME`.

Build against a real api only when asked: `VITE_DATA_MODE=live VITE_API_URL=<address>`, without the two mock variables. With `http://localhost:3001` the phone must be on USB with `adb reverse tcp:3001 tcp:3001` and the api running; say so.

Before building, check `applicationId` in `android/app/build.gradle` ends in `.dev`. If it does not, run `APP_ENV=dev pnpm --filter @ld/app-<slug> native:configure`, and do not commit the native project changes it makes.

Afterwards, say which app, branch and data mode the APK is, where it is, and how to install it (`adb install -r playtest/<slug>-playtest.apk`, which keeps the save; installing over the old one keeps the save too). Install it over adb yourself only when asked.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
