# Mobile app platform

A monorepo for designing, building and running mobile apps and games from one React and TypeScript codebase per product. Each product runs as an installable PWA and as an iOS and Android app through Capacitor, on a shared foundation: a design system built for phones, an offline write queue, a typed layer over native device APIs, a backend factory for Payload and Better Auth, and tooling that scaffolds, brands, checks and provisions each new app.

Seven products are built on it so far: a football club management game, a daily sports quiz with private leagues in football, rugby and motorsport editions, a realtime party game for a room full of phones, a 3D build-and-drive toy car game, an idle racing game, a walk-around pixel-art game played on a handheld drawn round it, and an offline workout logger. They share the platform without depending on each other.

I designed and built all of it: product and interaction design, the client apps, the backends, the realtime server, the shared packages and the tooling. How AI coding agents fit into that work is described [below](#working-with-ai-agents).

**Play in the browser:** [Pixel Pitch](https://playpixelpitch.app) · [Undisclosed Fee](https://undisclosedfee.app) · [Skirting Board GP](https://skirtingboardgp.lewisdigital.dev) · [Gym](https://gym.lewisdigital.dev). Pixel Pitch and Undisclosed Fee run against staging servers, so accounts and progress may be reset. Muddle Club follows once its room server is hosted.

**Contents:**
[Products](#products) ·
[Visual overview](#visual-overview) ·
[Technical highlights](#technical-highlights) ·
[Mobile architecture](#mobile-architecture) ·
[Technology](#technology-stack) ·
[Architecture](#architecture) ·
[Deep dives](#engineering-deep-dives) ·
[Design engineering](#design-engineering-and-user-experience) ·
[Accessibility](#accessibility) ·
[Performance](#performance) ·
[Quality](#testing-and-code-quality) ·
[AI agents](#working-with-ai-agents) ·
[Structure](#repository-structure) ·
[Getting started](#getting-started) ·
[Decisions](#technical-decisions-and-trade-offs) ·
[Next](#future-improvements) ·
[Licence](#licence)

## Products

| Product | What it is | What it exercises in the platform |
| --- | --- | --- |
| **Pixel Pitch** ([`apps/pixel-pitch`](apps/pixel-pitch)) | A pixel-art football club game: open packs, build a squad, play a league and cups on a timer, grow a stadium, join a crew. About 40 screens and five canvas mini-games. | Deterministic match engine shared by client and server, exactly-once purchases and rewards, RevenueCat, rewarded ads, local notifications, Apple and Google sign-in, sprite atlases, replays. |
| **Undisclosed Fee** ([`apps/undisclosed-fee`](apps/undisclosed-fee)) | A daily quiz where the rarer answer is worth more, played in private leagues with day and week tables. One game shipped as three store apps: football, rugby and motorsport. | Server-owned answers and clocks (answers never reach the client), per-player locks, scheduled jobs, shareable image cards, quiet-hours notifications. Editions: the client, server and rules are written once and every sport word comes from the edition. A question pipeline that knows no sport, with each sport as a plug-in, and Studio, a tool for reviewing the questions it makes. |
| **Muddle Club** ([`apps/roomsnug`](apps/roomsnug)) | Thirteen party games for up to twelve phones in one room: quiz, draw, bluff, shout and keep your tea level by tilting your phone. | A realtime room server on Cloudflare Durable Objects with hibernating WebSockets, a pure reducer for game rules, per-player redacted views, motion sensors. |
| **Brick Car** ([`apps/brick-car`](apps/brick-car)) | Build a toy car from bricks, drive it through challenges in a kitchen and a garden, change it and drive again. Runs entirely on the device. | three.js rendering, Rapier physics with a ray-cast vehicle, a fixed-step loop, landscape lock, an app with no backend at all. |
| **Gym** ([`apps/gym`](apps/gym)) | A workout logger for putting the phone down between sets: log a quick workout, follow your own programme with suggested weights, pick one of seven library programmes or answer a few questions to get one. Free weights, machines, holds, carries, cardio and supersets, with set and rest timers, warm-ups, plate guidance, a guide to every exercise, progress charts, records and backups, all on the device. | Durable data with no backend: every change is one IndexedDB transaction that fails visibly rather than silently, a filterable exercise list from the forms package, offline use from the first launch. |
| **Skirting Board GP** ([`apps/skirting-board-gp`](apps/skirting-board-gp)) | A tapping game: toy cars race round the skirting boards of a house. Tap the race for coins, spend them on faster motors and more cars, then plan and win races through twelve rooms to the House cup, and go on tour round 36 more houses for about three years of play. The cars keep earning while you are away. No sign-in, adverts or purchases. | An idle-game clock that pays time away once and never twice, a save kept in two alternating checksummed slots, a three.js race drawn at a quality tier that steps down when the phone cannot keep up, sounds made from arithmetic rather than audio files, a game menu docked over the live game. |
| **Little Fixing** ([`apps/little-fixing`](apps/little-fixing)) | A walk-around game: everything in the village is missing a small part, and you have a 3D printer. Nine places, sixty parts and a story, over about five hours. Boxes to lay out on the printer's plate and send off, a beach to comb for filament of your own, old things to take apart, a present to print for everybody, a notice board, a Saturday stall, two games to play on the pier, a day in every month that everybody turns up for, a railcar to three villages down the line, a new chapter that begins once the story has ended, twelve plans to build for the village with what you have saved, printers to send to everywhere that has written to you, something small to see to every day from January to March, and a book that adds all of it up. Finishing a place, or your own house, changes how you play. Upright it is a handheld with solid buttons; sideways the village fills the screen. No sign-in and no adverts: the high street is free, and one ticket opens the rest. | Phaser drawing a world that React's buttons drive, one game that carries on through a turn of the phone, pixel art painted in code and always drawn at whole device pixels, a test that plays the whole game to its ending, pretend players that hold the pace to a target, sounds and tunes made from arithmetic, one purchase with no account or server behind it. |
| **Template** ([`apps/template`](apps/template)) | The starting point every new app is copied from: auth, offline-first notes, settings. | The reference wiring for every shared package, and the integration tests that prove one user cannot reach another's data. |
| **Playground** ([`apps/playground`](apps/playground)) | Every shared component with sample data, in five themes, with a reduced-motion switch. | The design system in isolation. |

**Status.** All seven products are in development and playtesting at version 0.1.0. Each builds for iOS and Android through Capacitor and has been built as an Android playtest build; Pixel Pitch has [recorded device playtests](docs/products/pixel-pitch/playtests). Four run on the web as public PWAs ([links above](#lewis-digital-mobile-platform)). The store release tooling is written, but no app has been published to the App Store or Google Play yet.

## Visual overview

| Pixel Pitch | Undisclosed Fee | Muddle Club |
| --- | --- | --- |
| ![Pixel Pitch wordmark in pixel lettering](apps/pixel-pitch/brand/og-image.png) | ![Undisclosed Fee wordmark on slanted broadcast banners](apps/undisclosed-fee/brand/og-image.png) | ![Muddle Club wordmark on tilted cards](apps/roomsnug/brand/og-image.png) |

Every logo, icon, favicon, store graphic and launch screen above is drawn from code by each app's `brand/build.ts` ([how](docs/brand.md)).

![Three frames from Pixel Pitch's 2.5D match replay: a diving save, a near miss and a goal](docs/products/pixel-pitch/reference/replays/finishes.png)

*Pixel Pitch match replays, rendered in the app from the same seeded match the server plays.*

### The apps in motion

| Pixel Pitch | Undisclosed Fee | Muddle Club |
| --- | --- | --- |
| ![Pixel Pitch: founding a club, the first match's penalty, the squad, then tearing open a pack and turning over three player cards](docs/media/pixel-pitch.gif) | ![Undisclosed Fee: the how-to-play cards, five timed questions answered from the suggestion list, then the day's window of signings and every valid answer](docs/media/undisclosed-fee.gif) | ![Muddle Club: creating a room, pretend players taking seats, a Quick Quiz countdown and questions, the winner and the room's scores](docs/media/muddle-club.gif) |
| Found a club, play the first match, open a pack | Today's five questions, then the window | Start a room and play a Quick Quiz |

| Skirting Board GP | Gym |
| --- | --- |
| ![Skirting Board GP: toy cars racing round a bedroom skirting board, the oval rebuilt as a figure-eight flyover, then a track under the desk and one out into the hallway, the coins and earnings per second climbing with each](docs/media/skirting-board-gp.gif) | ![Gym: logging a set of bench press with the plates drawn on the bar, finishing and saving the workout as Push day, then setting up the Foundations programme for dumbbells only and starting Full body A with a suggested weight](docs/media/gym.gif) |
| Build every track while the race keeps running | Log and save a workout, then start a library programme |

![Brick Car: choosing the Racer, picking a brick, colour and mirror in the builder, then a countdown and a run down the kitchen ramp to the results](docs/media/brick-car.gif)

*Brick Car: change the car in the builder, then drive it.*

Each clip is one of the app's own Playwright journeys, recorded in Chromium on the Android phone profile with mock data and slowed to a readable pace. The Undisclosed Fee journey gives the same name to every question on purpose, so each answer comes out as a £50m panic buy. Muddle Club's other players are the practice room's pretend players. Skirting Board GP's journey is handed the coins for each track through its playtest tools, so the whole house is built in ten seconds rather than an evening of tapping. Gym's clip is two journeys, one after the other.

<!--
  STILL TO CAPTURE (save under docs/media/):
  1. Undisclosed Fee on a real phone: a question with the answer field docked above the keyboard
  2. Muddle Club on three real phones joining one room (screen recording)
  3. Template notes: write a note offline, see "pending", reconnect, see it sync
  4. Playground: the same components in two themes side by side
-->

## Technical highlights

| | Problem | Approach |
| --- | --- | --- |
| **Write-ahead outbox** | Phones lose signal, apps get suspended, users switch accounts with writes queued. | Every write is stored in IndexedDB before it is sent, replayed in order, never dropped for being offline, held (not replayed as someone else) on a 401, and only removed when the server confirms. [Source](packages/offline/src/outbox.ts) · [deep dive](docs/engineering-highlights.md#1-a-write-ahead-outbox-that-never-loses-or-reorders-a-write) |
| **Exactly-once actions** | A purchase or reward whose answer is lost on a train may have been applied; retrying must not apply it twice. | The client keeps one idempotency key per intent until the server answers; the server claims the key in its own commit, replays the stored answer for a repeat and runs side effects only after commit. [Client](packages/api-client/src/operations.ts) · [server](packages/backend/src/actions.ts) |
| **Native abstraction** | Device APIs differ by platform, some need permissions and store disclosures, and app code should never depend on a plugin. | `@ld/native` is the only package allowed to import Capacitor plugins. It returns typed results with web fallbacks, and opt-in capabilities are switched on per app and checked against its dependencies. [Mobile architecture](docs/mobile-architecture.md) |
| **Shared deterministic rules** | A match previewed on the phone must give the same score the server decides. | Each game's rules are a pure `core` package with a seeded, forkable RNG and no clock or randomness of its own. The app and the api import the same functions. [Source](apps/pixel-pitch/core/src/match.ts) |
| **Realtime rooms** | Twelve phones on flaky Wi-Fi, deadlines that must fire when nobody sends anything, and an idle lobby that should cost nothing. | Game rules as a pure reducer of events; a thin Durable Object that hibernates between events and sets one alarm for the next deadline. [Rules](apps/roomsnug/core/src/room.ts) · [server](apps/roomsnug/room/src/room-object.ts) |
| **Executable architecture** | Conventions erode across many apps and many changes. | More than forty rules (import direction, plugin isolation, token storage, server clock in screens, deterministic cores, CI scope) run as a tested check in every workspace on every pull request. [Source](tooling/architecture-check/architecture-check.sh) |
| **Tooling for the next app** | Starting an app means bundle ids, icons, native permissions, databases, DNS and deploys. | `create:app` scaffolds an app from the template; `brand:build` draws every icon from code; `native:configure` writes native projects from `app.meta.ts`; `provision:api` creates hosting, database, email and DNS, idempotently. [Tooling](#tooling) |

## Mobile architecture

The full write-up, including what every app uses and a tap-to-device sequence diagram, is in **[docs/mobile-architecture.md](docs/mobile-architecture.md)**.

**One codebase, three targets.** Each client builds as a PWA (`build`) or as the web bundle inside the native shell (`build:native`, then `cap sync`). One file, `app.meta.ts`, defines the app's identity, orientation, sign-in methods and native capabilities, and is read by the web manifest, the Capacitor config, the native project generator and the app's backend. Dev, staging and production builds get separate bundle ids, so all three install side by side.

**Native code sits behind one package.** App code imports `@ld/native` and `@ld/native/react`; the architecture check fails any direct plugin import elsewhere. Each wrapper decides what the web should do and returns a result the screen can act on:

```mermaid
flowchart LR
  A["App code<br/>share · haptics · camera · tilt"] --> E["@ld/native entry"]
  E --> P{"isNativePlatform()"}
  P -- "iOS / Android" --> C["Capacitor plugin<br/>Haptics · Share · Filesystem<br/>Camera · SecureStorage"]
  P -- "Web / PWA" --> W{"Browser API<br/>available?"}
  W -- "yes" --> B["navigator.vibrate<br/>navigator.share with files<br/>photo picker"]
  W -- "no" --> F["Degrade: download the file,<br/>skip the buzz, or return<br/>'unsupported'"]
  C --> R["Typed result<br/>'shared' · 'cancelled' · 'pending'<br/>'denied' · 'unsupported'"]
  B --> R
  F --> R
```

**Baseline and opt-in.** Plugins with no permission prompt (share, haptics, status bar, network, secure storage and so on) are available to every app. Push, location, biometrics, barcode scanning, native audio, file picking, live updates and ads are opt-in: each is a separate entry point, imported lazily, and turned on in `app.meta.ts`, which then writes the native permissions. A capability switched on without its plugin, or a plugin declared with its capability off, fails the configure step.

**Consuming it.** The template wires lifecycle, deep links and offline sync in a few lines ([`App.tsx`](apps/template/app/src/app/App.tsx)):

```tsx
// apps/template/app/src/app/App.tsx (NativeRuntime)
const { onResume, onPause } = useAppState()
const outbox = useOutbox()

useDeepLinks(path => navigate(path))
useBackButton({ onBack: () => navigate(-1) })

useEffect(() => onResume(() => {
  void outbox?.flush()
}), [onResume, outbox])

// Leaving the app mid-save would otherwise freeze the write until the next launch. The OS gives a few seconds.
useEffect(() => onPause(() => {
  if (outbox)
    void finishInBackground(() => outbox.flush())
}), [onPause, outbox])
```

<details>
<summary><strong>What is implemented, wired, and only available</strong></summary>

| Status | Capabilities |
| --- | --- |
| **Used by apps** | Platform checks, splash screen, status bar, app lifecycle, network status, deep links (Universal Links and App Links), Android back button, haptics through a per-app preference, share and image share, secure credential storage (Keychain and Keystore), in-app browser, file export, clipboard, keep awake, orientation lock, motion sensor tilt, finishing writes in the background, Apple and Google sign-in, in-app purchases (RevenueCat), local notifications, rewarded ads (AdMob) |
| **Wired, switched off** | Push notifications through Firebase (registration, token storage on the server, tap routing) and live web-bundle updates: code paths exist in the apps; the capability is off until accounts are set up |
| **Available, not yet used** | Camera and photo picker, location, biometrics, barcode scanning, native audio, file picker, store review prompt, store update check, app badge, device summary |
| **Not yet run** | The signed store release workflow ([`release-native.yaml`](.github/workflows/release-native.yaml)) |

Per-app detail is in [what each app actually uses](docs/mobile-architecture.md#what-each-app-actually-uses).

</details>

## Technology stack

| Technology | Purpose | How it is used here |
| --- | --- | --- |
| React 19, TypeScript (strict) | UI and language | Every client. External stores (network, app state, outbox, clocks, theme) are read with `useSyncExternalStore`. |
| Vite 7 | Build | One shared `createViteConfig` per app: PWA, brand icons, app-shell first paint, vendor chunks, build guards that refuse a mock-data production build. |
| Capacitor 8 | iOS and Android shells | The web bundle runs in a native web view. Only `@ld/native` touches plugins; native projects are generated from `app.meta.ts` with Trapeze. |
| React Router 7 | Routing | Data router with nested layouts as shells (tabs, stack, auth). Route `handle` carries titles. No loaders for api data. |
| TanStack Query 5 | Server state | Queries and optimistic updates, persisted to IndexedDB for 24 hours, scoped per project and user. Mutations are never persisted. |
| Zustand | Session and UI state | Auth status and UI flags. Never holds credentials. |
| IndexedDB (idb-keyval) | Device storage | The query cache, the write-ahead outbox, and device-only apps such as Brick Car. |
| Tailwind CSS 4, DaisyUI 5 | Styling | The only component layer. Shared components use theme tokens, never colours; a lint rule bans colour literals in apps that opt in. |
| React Hook Form, Valibot | Forms and validation | Shared form fields and an accessible combobox; Valibot also validates the realtime protocol. |
| Payload 3, Better Auth, Postgres | Backend per product | `@ld/backend` builds each api: accounts, owner-scoped collections, group data, idempotent actions, purchases, push, cron. Deployed to Vercel with Neon Postgres. |
| Cloudflare Workers, Durable Objects | Realtime | Muddle Club's room server: one object per room, hibernating WebSockets, alarms. |
| three.js, Rapier | 3D and physics | Brick Car's builder and driving simulation. |
| Phaser 4 | 2D game engine | Little Fixing's village: the camera, the light and drawing order. The rules and the buttons are outside it. |
| Canvas 2D | Game rendering | Pixel Pitch's mini-games and replays, through `@ld/game` (fixed-step loop, atlases, recolouring, audio). |
| RevenueCat, AdMob, Firebase Messaging | Store services | Purchases with a server-side ledger, rewarded ads with server-side verification, push. |
| PostHog, Sentry | Telemetry | Consent-gated: SDKs load only after a yes, with a typed event map checked at compile time. |
| Vitest, Playwright | Testing | Unit and integration tests; end-to-end tests on Android phone, iPhone and tablet profiles. |
| pnpm, Turborepo, Changesets | Monorepo | Workspace catalog pins one version of each dependency; Turbo runs affected tasks; Changesets versions each app. |

## Architecture

The repository is organised so that products share mechanisms, not code paths into each other.

```mermaid
flowchart TB
  subgraph Apps["apps/ (one folder per product)"]
    direction LR
    PP["Pixel Pitch<br/>app · api · core · art · brand"]
    UF["Undisclosed Fee<br/>core · client · server · pipeline · studio<br/>3 editions: app · api · content · brand"]
    MC["Muddle Club<br/>app · core · room · content · brand"]
    BC["Brick Car<br/>app · core"]
    SB["Skirting Board GP<br/>app · core · art · brand"]
    LF["Little Fixing<br/>app · core · brand"]
    GY["Gym<br/>app · brand"]
    TP["Template<br/>app · api · brand"]
  end

  subgraph Client["Client packages"]
    direction LR
    UI["@ld/ui<br/>@ld/mobile-ui<br/>@ld/forms<br/>@ld/app-kit"]
    NATIVE["@ld/native<br/>@ld/native/react"]
    DATA["@ld/offline<br/>@ld/api-client<br/>@ld/react-utils"]
    GAME["@ld/game<br/>@ld/pwa<br/>@ld/telemetry"]
  end

  subgraph Server["Server packages"]
    BACKEND["@ld/backend<br/>Payload + Better Auth factory"]
  end

  UTILS["@ld/utils<br/>pure helpers: seeded RNG, notification policy, time"]

  subgraph Config["Build config and tooling"]
    direction LR
    CFG["@ld/config-vite · config-capacitor<br/>config-eslint · config-typescript<br/>config-vitest · config-playwright"]
    TOOL["tooling/: create-app · brand · native<br/>architecture-check · provision · ci"]
  end

  Apps --> Client
  Apps --> Server
  Client --> UTILS
  Server --> UTILS
  Apps -. "built and checked by" .-> Config
  CAP[("Capacitor plugins")]
  NATIVE --> CAP
```

**How products stay independent.**

- **Apps own product; packages own mechanism.** Routes, screens, themes, copy, game rules, database collections, which writes are queued, push handling and deep-link targets live in the app. Storage, the outbox, the app shell, dialogs, native wrappers and the backend factory live in packages. Packages never import from `apps/`.
- **Shared components are themed, not styled.** They use DaisyUI tokens and CSS variables that each app's theme sets (display font, banner slant, label font), so the same `ConfirmDialog`, settings rows and toasts, take on each app's look in every app that uses them.
- **Opt-in by entry point.** `@ld/native` has 17 subpath exports and `@ld/utils` one per helper, so an app bundles only what it imports.
- **One backend and database per product.** Products share account, privacy and purchase code through `@ld/backend`, but never data ([why](docs/backend.md#why-one-backend-per-app)).
- **Lifting, not copying.** A component another app could use is moved into a package, themed by tokens, given tests and a playground page, and the app it came from is switched to it in the same change.

**Inside an app** imports flow one way: `pages → features → shared packages`. A feature never imports another feature; shared folders never import features or pages. Both ESLint and the architecture check enforce it, the latter resolving relative paths.

**Data flow.**

```mermaid
flowchart LR
  S["Screen"] -->|read| Q["TanStack Query<br/>(persisted cache)"]
  S -->|write| M["Mutation<br/>optimistic update"]
  M --> O["Outbox<br/>IndexedDB, in order"]
  O --> C["@ld/api-client<br/>cookie on web, token on native"]
  Q --> C
  C -->|"/api"| B["App api<br/>Payload + Better Auth"]
  B --> A["defineAction<br/>idempotent, one transaction"]
  B --> CO["ownedCollection<br/>owner-scoped access"]
  A --> PG[("Postgres")]
  CO --> PG
  S -.->|session, UI| Z["Zustand"]
```

- **TanStack Query** is server state; **Zustand** is session status and UI state; **the outbox** is the only durable write queue.
- **The server decides.** Anything that grants, charges or rolls is a `defineAction`: authenticated, idempotent, rate limited and transactional. The client asks.
- **Privacy by construction.** Every collection holding user data is declared with `ownedCollection`, which sets the owner from the session and scopes access to it; shared group data uses `groupCollection`, read by members and written only by actions. The architecture check fails a collection that does neither without an explicit public-data marker, and integration tests against real Postgres prove one user cannot read another's rows.
- **The server owns time.** Timestamps are stored, never counters; clients display deadlines with the server's clock.

More: [architecture](docs/architecture.md), [shared packages](docs/shared-packages.md), [backend](docs/backend.md), [games](docs/games.md).

## Engineering deep dives

Short versions; each links to a longer write-up with code in **[docs/engineering-highlights.md](docs/engineering-highlights.md)**.

<details>
<summary><strong>1. The outbox stops at the first retryable failure, so writes never land out of order</strong></summary>

[`packages/offline/src/outbox.ts`](packages/offline/src/outbox.ts)

```ts
// packages/offline/src/outbox.ts, inside drain()
catch (error) {
  if (isAuthError(error)) {
    await hold(item.id, error)
    break
  }

  if (!isRetryable(error)) {
    await drop(item.id, error)
    continue
  }

  // Stop here so later writes never land before this one.
  await deferRetry(item.id, error)
  break
}
```

Three outcomes, three behaviours: a 401 parks the write for its owner, a refusal drops it and tells the player, anything retryable keeps its place and backs off. Before every request the outbox checks that the signed-in session still belongs to its user, so a sign-out mid-flush never sends one person's writes with the next person's credentials. [Full write-up](docs/engineering-highlights.md#1-a-write-ahead-outbox-that-never-loses-or-reorders-a-write)

</details>

<details>
<summary><strong>2. One intent keeps one idempotency key until the server answers</strong></summary>

[`packages/api-client/src/operations.ts`](packages/api-client/src/operations.ts) and [`packages/backend/src/actions.ts`](packages/backend/src/actions.ts)

```ts
// packages/api-client/src/operations.ts
async function run<T>(intent: OperationIntent, send: (key: string) => Promise<T>): Promise<T> {
  const record = await begin(intent)
  let result: T
  try {
    result = await send(record.key)
  }
  catch (error) {
    if (operationAnswered(error))
      await settle(record)
    throw error
  }
  await settle(record)
  return result
}
```

The key survives reloads. A 4xx settles the intent; a network failure, 5xx, 408, 409 or 429 does not, so the next tap replays the first answer instead of buying twice. On the server, the key is claimed in its own commit so a concurrent duplicate sees it, and an abandoned claim is taken over with a single conditional delete that cannot race the original. [Full write-up](docs/engineering-highlights.md#2-exactly-once-server-actions-across-lost-answers-and-app-restarts)

</details>

<details>
<summary><strong>3. Native listeners are reference-counted so Strict Mode leaves exactly one</strong></summary>

[`packages/native/src/shared-subscription.ts`](packages/native/src/shared-subscription.ts)

Capacitor adds and removes listeners asynchronously, and React Strict Mode mounts, unmounts and mounts again in one tick. Start and stop are serialised on a promise chain, and each step reconciles against the live subscriber count, so release-then-subscribe is a no-op. `useNetworkStatus`, `useAppState` and `useKeyboard` are built on it and read through `useSyncExternalStore`. [Full write-up](docs/engineering-highlights.md#3-one-native-listener-however-many-components-and-remounts)

</details>

<details>
<summary><strong>4. A realtime room is a pure function of events</strong></summary>

[`apps/roomsnug/core/src/room.ts`](apps/roomsnug/core/src/room.ts)

`reduce(room, event, ctx)` handles join, rejoin, seen, gone, tick, unlock and message, then settles the room: marks away players, promotes a new host, pauses a game that has too few players, and ticks until nothing moves. `nextWakeAt` tells the Durable Object when to set its alarm, so the server sleeps between events. Because it is pure, the same rules run in the browser for a practice room with bot players, and every game is tested by feeding events and a fake clock. [Full write-up](docs/engineering-highlights.md#5-a-realtime-party-game-as-a-pure-reducer-inside-a-durable-object)

</details>

## Design engineering and user experience

The design system and the products were designed together, and most of the platform's UX rules came from watching people play on real phones.

- **A rulebook written from bugs.** [`docs/mobile-ux.md`](docs/mobile-ux.md) records each rule with the problem that caused it: Home sits after Back on every off-home screen because players got lost several screens deep; repeated toasts collapse into one with a count, after seven arcade skips once stacked seven identical toasts on screen; overlays render into `document.body` because a sheet inside an animated block became a clipped strip. Several of these are enforced by the architecture check.
- **Components that cannot drift.** Shared components use theme tokens only. Display type and shapes (`--font-display`, `--ld-slant`, `--ld-label-font`) come from each app's theme, so visually distinct apps share one component set: confirmations, settings rows, toasts, the app shell and sheets are the same code in every app that uses them. The [playground](apps/playground) shows every component in five themes.
- **Every screen has a state for every moment.** Screens render cached data, a pending state or an empty state, never a blank page waiting for the network. In the template, only the list waits; a note written offline shows as pending and syncs later ([`NotesScreen.tsx`](apps/template/app/src/features/notes/components/NotesScreen.tsx)).
- **Layout that respects the device.** The app shell is a fixed-height column that ends at the on-screen keyboard and keeps clear of the notch and home indicator through `--safe-*` variables. Actions that must stay in reach sit in a `ScreenFooter` outside the scroll. Lists and grids reserve their space so nothing jumps when data arrives.
- **Feedback you can feel.** Buttons sink when pressed and tick under the thumb, through one per-app vibration switch. Countdowns build from a light to a heavy tick over their last ten seconds. Destructive actions confirm with a dialog, never `window.confirm`.
- **Motion with restraint.** Shared motion (`Reveal`, `Stagger`, banners, tickers) caps stagger delays and stops entirely under `prefers-reduced-motion`, or a low-effects mode that also turns on for low-memory devices.
- **Honest time.** Any deadline on screen uses the server's clock, measured from when the response arrived, so a phone set to the wrong time, or a cached screen shown an hour later, never shows a closed round as open.

## Accessibility

What is implemented, with no claim of formal WCAG conformance (no audit has been run):

- **Dialogs and sheets** move focus in, trap Tab inside, close on Escape and return focus to the opener. A stack of traps means a dialog opened from a sheet does not fight it for focus ([`focus-trap.ts`](packages/react-utils/src/focus-trap.ts), [`dialog-focus.ts`](packages/react-utils/src/dialog-focus.ts)).
- **Keyboard patterns**: segmented controls are radio groups with arrow, Home and End keys; arrow keys in the card stepper; a WAI-ARIA combobox with `aria-activedescendant` ([`combobox.tsx`](packages/forms/src/combobox.tsx)); keyboard play in Pixel Pitch's canvas mini-games.
- **Screen readers**: one live region for toasts, and others for suggestion counts, copy confirmations and the card stepper; form errors linked to their field with `aria-invalid` and `aria-describedby`; screen-reader-only table captions; a descriptive label on every game canvas, including Pixel Pitch replays labelled with the minute and commentary and Brick Car's builder, driving and replay views.
- **No gesture-only actions in the shared kit**: `PullToRefresh` has a Refresh button that appears on keyboard focus. Pinch-zoom is allowed in every app; Brick Car's driving surface stops a pinch itself instead of the page turning zoom off.
- **Touch targets** of at least 44px on icon buttons, the back button, tab bar items and stepper pips. Disabled boxed buttons use `aria-disabled` so they stay focusable and announced.
- **Reduced motion** through `prefers-reduced-motion` and an in-app switch. Tab bars mark the active tab with a bar, not colour alone. A WCAG contrast-ratio helper is in [`@ld/utils`](packages/utils/src/color/contrast.ts).

**Automated checks.** The template's full Playwright suite runs axe (WCAG 2.1 A and AA rules) on the sign-in screen, its error state and each signed-in tab, in light and dark mode ([`a11y.spec.ts`](apps/template/app/tests/e2e/a11y.spec.ts)). Its first run caught the light theme's error red at 4.0:1 against white, now 5.6:1. Lighthouse is run locally with an accessibility floor of 95 before a release.

Known gaps, listed so they are not mistaken for oversights:

- The axe checks cover the template only, and like the rest of the full suite they run on a developer's machine, not in CI. The products' screens have not had them yet.
- Pixel Pitch's own sub-tabs use tab roles without tab panels.
- Some gesture shortcuts (such as the card stepper's Next button) are hidden on touch screens, which hides them from phone screen-reader users too.

## Performance

No performance figures are claimed here; these are the mechanisms in the code.

- **Pay only for what you import.** `@ld/native` exposes 17 entry points with optional peer dependencies, and opt-in features (push, ads, notifications, live updates, social sign-in) are loaded with dynamic `import()` at the moment they are needed. Telemetry SDKs load only after consent.
- **Bundle budgets in CI.** Each app's initial JavaScript is gzipped and checked against a budget in [`apps.config.json`](tooling/apps/apps.config.json) (170 KB for the template, 400 KB for most of the products, 90 KB for Little Fixing, whose first download is only its first screen) on every pull request that affects the app. React, the router and TanStack Query are split into long-lived vendor chunks.
- **A first screen that does not grow with the app.** Little Fixing draws its title from the first download alone, and the rules, the words and every page come in one piece after it, and then the engine. [`useLatePiece`](packages/pwa/src/late-piece.ts) does it for any app, with words and a way on when a file does not come, and `later` in the shared Vite config has the rest on its way before React starts.
- **Deferred work starts after the first screen.** Prefetching other tabs' code on first idle measurably slowed first load in one app, so deferred work now waits for the first screen ([rule](docs/mobile-ux.md#first-load)).
- **One timer for every countdown.** `useNow` shares a single interval per tick length across components, so a screen with ten countdowns wakes once a second.
- **Game loops that stop when hidden.** `@ld/game`'s fixed-step loop caps steps per frame, caps draw rate separately in low-effects mode and cancels `requestAnimationFrame` while the page is hidden.
- **Caching that is safe on a shared device.** The service worker caches the app shell only and never `/api` responses; the query cache is persisted in IndexedDB under keys scoped to the project and user.
- **Listener hygiene.** Native listeners are reference-counted, window and viewport listeners are removed on unmount, and viewport updates are coalesced into one animation frame.

## Testing and code quality

**Test files:** 839 in total.

| Kind | Files | Where |
| --- | --- | --- |
| Unit | 721 | Shared packages (112), game rules in each `core` (278 across Pixel Pitch, Brick Car, Undisclosed Fee, Muddle Club, Skirting Board GP and Little Fixing), app logic, the room server, tooling (24) |
| Integration | 68 | Each api against a real Postgres (Pixel Pitch 42, Undisclosed Fee 13 run against each of its three edition apis, Template 12) and the Muddle Club Worker (1) |
| End-to-end | 50 | Playwright on Android phone, iPhone and tablet profiles, with mock data, including axe accessibility checks in the template |

**Architecture check.** [`architecture-check.sh`](tooling/architecture-check/architecture-check.sh) runs in every workspace. Its rules, by group:

<details>
<summary>Rules enforced</summary>

- **Client apps**: no api or auth client inside components; shared folders never import features or pages; features never import each other (aliases and resolved relative paths); no queries or mutations in pages; no persisted TanStack mutations; no Capacitor or Sentry Capacitor imports; no `navigator.onLine`; no tokens in `localStorage`; no service worker registration outside `@ld/pwa`; no backend imports; only `import type` from an api package; no secret-looking `VITE_` variables; no direct PWA plugin; no `Date.now()` or `new Date()` in screens; no direct haptics in screens; no raw `env(safe-area-inset-*)`; no browser dialogs; an allow-list for exceptions that fails when an entry goes stale.
- **APIs**: every collection is owned, group or marked public; no server imports in client components; no secret-looking `NEXT_PUBLIC_` variables; bulk writes pass their result to `assertBulk`.
- **Game rules (`core`)**: no React, Phaser, Capacitor, Payload or Node imports; no `Math.random`, `Date.now`, `performance.now`, `crypto.randomUUID` or `new Date()`.
- **Workers**: no app framework imports; no secrets in the committed config.
- **Shared packages**: a forbidden-dependency list per package; plugins only in `@ld/native`; packages never import apps.
- **CI**: workflows may run only the smoke tests, never the full end-to-end suite or Lighthouse.
- **Size**: no source file over 500 lines.

The check has its own tests, which build throwaway workspaces and run the real script.

</details>

**Continuous integration** ([`checks.yaml`](.github/workflows/checks.yaml)) runs only what must block a merge, on the workspaces a change affects: lint, types, unit tests and the architecture check; for each client a mock-data production build, the bundle budget and the `@smoke` end-to-end tests on the phone profile (capped at three minutes); for each api migrations on an empty Postgres, integration tests and a production build. [`native.yaml`](.github/workflows/native.yaml) builds Android for the apps a pull request affects, and iOS on `main` for the apps a push changed (or every app, run by hand). The Android builds keep Gradle and its libraries between runs. [`security.yaml`](.github/workflows/security.yaml) audits dependencies on every pull request, every push to `main` and weekly, and Dependabot keeps the GitHub Actions, pinned by commit, up to date. The full end-to-end suite and Lighthouse run locally.

**Type safety.** TypeScript `strict` with unused locals and parameters as errors. There is no `any` and no `@ts-ignore` in shared package source; `@ts-expect-error` appears only in compile-time tests of the telemetry event map. The backend factory uses documented casts where a shared package cannot name each app's generated Payload types.

| Command | What it runs |
| --- | --- |
| `pnpm review` | Lint, types, unit tests and the architecture check across the repo |
| `pnpm test:tooling` | Tests for the scaffolder, brand, native, provisioning, deploy, CI, docs and registry tooling |
| `pnpm --filter <api> test:integration` | Access control, auth, actions and purchases against real Postgres (`pnpm db:dev` first) |
| `pnpm --filter <app> test:e2e:smoke` | The `@smoke` journeys on the Android phone profile: what CI runs |
| `pnpm --filter <app> test:e2e` | The full Playwright suite on phone, iPhone and tablet. Local only |
| `pnpm lighthouse <app>` | Mobile Lighthouse on a mock-data production build. Local only, before a release |

## Working with AI agents

This repository is built to be worked on by AI coding agents under my direction, and most commits in the private history it was published from (291 of 343) were co-authored with one. I set the product direction, design the interactions and architecture, write and maintain the rules, review the changes and test the results on devices. The structure exists so that this way of working produces consistent, safe code rather than drift:

- **Written rules** in [`AGENTS.md`](AGENTS.md): import boundaries, where state lives, how the backend grants things, how to version a change, what "done" means.
- **Enforced rules**: the architecture check, lint rules and type checks turn the most important of those rules into failures, so they hold however a change was written.
- **A feedback loop from real devices**: a [playtest-feedback skill](.claude/skills/playtest-feedback/SKILL.md) turns notes from a phone playtest into fixes, and folds any lesson that applies to every app into the shared packages, the template and the UX rulebook.
- **Decisions on record**: proposals, playtests, research and handovers for each product live in [`docs/products`](docs/products/README.md) with a status that moves from proposed to built.

## Repository structure

```txt
apps/<slug>/
  app/        React + Capacitor client (@ld/app-<slug>), with app.meta.ts as its identity
  api/        Payload + Better Auth backend (@ld/api-<slug>), one database per product
  core/       Games: pure, deterministic rules shared by app and api
  room/       Realtime room server, a Cloudflare Worker (Muddle Club)
  client/, server/  One product shipped as several store apps keeps its screens and backend here, once (Undisclosed Fee)
  pipeline/, studio/  Undisclosed Fee's question pipeline and the tool for reviewing what it makes
  content/    Questions, packs and themes as data
  art/        Source art, sprite sheets and audio
  brand/      build.ts draws the logo, icons, store images and launch screens
packages/
  ui, mobile-ui, forms        Design system: primitives, phone shell and patterns, forms
  app-kit                     Screens and set-up every app shares: sign-up and password screens, env, auth actions
  native                      The only package that touches Capacitor plugins
  offline, api-client         Write-ahead outbox, typed api client with idempotent operations
  react-utils, pwa            Hooks (clocks, focus, theme, viewport), service worker and install prompt
  game, telemetry, utils      Game kit, consent-gated analytics, framework-free helpers
  backend                     Server-only factory for every product's api
  config-*                    Shared Vite, Capacitor, ESLint, TypeScript, Vitest and Playwright config
tooling/
  architecture-check          The rules above, as a tested script
  create-app, brand, native   Scaffolding, icon generation, native project configuration and releases
  editions                    A new edition of a product, and the test that keeps editions' shared files in step
  provision, deploy, cms      Hosting, database, email and DNS; Vercel build; local Postgres
  apps, ci, docs              App registry, CI helpers (affected apps, bundle budget, Lighthouse), docs index
docs/                         Guides, and product documents under docs/products/
```

### Tooling

| Command | What it automates |
| --- | --- |
| `pnpm create:app -- --name "My App" [--kind game] [--write] [--native]` | Copies the template, renames packages, writes `app.meta.ts`, creates a database and registry entry, draws placeholder icons and, with `--native`, adds iOS and Android projects. A dry run until `--write`. |
| `pnpm create:edition --sport <id> --accent <#rrggbb> --write` | Adds an edition of Undisclosed Fee for another sport: its app, api, brand and content, from the files every edition shares. A tooling test fails when an edition's copy of a shared file drifts. |
| `pnpm pipeline <sport> <command>`, `pnpm studio <sport>` | Build, check and review an edition's questions. Each sport keeps its working database in a git-ignored `.data/`. |
| `pnpm --filter <app> brand:build` | Draws every logo, favicon, PWA and store icon, feature graphic, splash and notification icon from code and installs them into the web and native projects. |
| `pnpm --filter <app> native:configure` | Writes bundle ids, permissions, entitlements, privacy manifest, push files and icons into the native projects for `APP_ENV`, after checking capabilities against dependencies. |
| `pnpm provision:api <slug> <staging\|prod>` | Creates the Vercel project, Neon database, Resend domain, DNS records and environment variables. Plans first, asks once, never adopts an unrecorded resource, keeps account keys in the macOS Keychain. |
| `pnpm --filter <app> ota:publish` | Builds, hashes and uploads a web bundle as a live update for installed apps ([live updates](docs/ota.md)). |

## Getting started

**Prerequisites:** Node 22 or later, pnpm 9 (`corepack enable`), and for native builds Xcode or Android Studio. Docker is optional.

**Explore without any accounts or credentials.** Every client defaults to mock data in development, so no backend, database or keys are needed:

```bash
pnpm install
pnpm --filter @ld/app-template dev          # http://localhost:5173
pnpm --filter @ld/app-pixel-pitch dev       # each app runs on 5173; start one at a time
pnpm --filter @ld/app-playground dev        # every shared component: http://localhost:5180
```

**Run the template against its real backend:**

```bash
pnpm db:dev                                 # local Postgres on :54330 without Docker (or: pnpm db:up). Leave it running
pnpm --filter @ld/api-template cms:migrate
pnpm --filter @ld/api-template dev          # api on :3001; needs no environment variables locally
# then set VITE_DATA_MODE=live in apps/template/app/.env.local
pnpm --filter @ld/app-template dev          # /api is proxied to :3001
```

The committed `.env.example` files list every variable with placeholder values. In production the api refuses to start with default secrets, a short auth secret or captured email.

**Tests and builds:**

```bash
pnpm review                                         # lint, types, unit tests, architecture check
pnpm --filter @ld/api-template test:integration     # needs pnpm db:dev running
pnpm --filter @ld/app-template test:e2e:smoke       # Playwright, mock data
pnpm --filter @ld/app-template build                # PWA production build (VITE_DATA_MODE=live, or VITE_ALLOW_MOCK_BUILD=1)
```

**Native:**

```bash
pnpm --filter @ld/app-template build:native
pnpm --filter @ld/app-template cap:dev:android      # live reload on a device or emulator
```

See the [new app playbook](docs/new-app-playbook.md), [native apps](docs/native.md) and [native release](docs/native-release.md).

## Technical decisions and trade-offs

| Decision | Why | Cost |
| --- | --- | --- |
| **Capacitor rather than React Native** | One web codebase serves the PWA, iOS and Android, and the same screens are tested in a browser with Playwright. Games use Canvas and WebGL directly. | Web-view rendering rather than native widgets, so native feel is engineered (press states, haptics, safe areas, keyboard handling) rather than free. |
| **An outbox rather than persisted mutations** | Ordered replay, per-user ownership, auth holds and a clear "saved on this device" state, which persisted TanStack mutations cannot give. | Every queued write needs an idempotent handler, and one stuck write blocks those behind it. |
| **Cookie on the web, Keychain token on native** | No token is reachable from page JavaScript on the web; native apps cannot rely on third-party cookies. | Two auth modes in the api client and the backend, both covered by integration tests. |
| **One backend per product** | Each product's data, schema and deploys are independent; a problem in one cannot leak into another. | More deploys and databases to run, which is why provisioning is automated. |
| **Server-authoritative actions** | Anything that grants or charges is decided, logged and replayable on the server. | More round trips; previews use the shared `core` rules so the client still feels instant. |
| **A grep-based architecture check rather than an AST tool** | Runs identically on a laptop and a CI runner with no extra dependencies, and new rules take minutes to add. | It can be stepped around by unusual syntax; the riskiest rules have their own tests, and lint covers some of the same ground with a parser. |
| **DaisyUI as the only component layer** | One set of tokens to theme; shared components stay small and consistent across apps. | Distinctive app styles are built on top through CSS variables rather than from scratch. |
| **Only smoke tests in CI** | Merges stay fast; the journeys a player cannot do without are always checked. | The full suite and Lighthouse depend on being run locally before releases. |

## Future improvements

Not yet done, in rough order:

- **First store release** of one product, running the release workflow end to end and switching on push and live updates.
- **Accessibility checks in every app**: axe on the products' main screens, and the gaps listed above.
- **Shared integration test harness**: each api still carries its own copy of the tests that prove the shared backend, and the template's notes collection stays in the products as their only player-written collection for those tests to use.
- **Stricter types**: `noUncheckedIndexedAccess`, and typed helpers to retire the casts in the backend factory.
- **A public demo** of each PWA on its domain.

## Author

**Jake Lewis** · GitHub [@javelinjake](https://github.com/javelinjake)

I work where design, front-end engineering and product meet: shaping how a product should feel, then building the system that makes it work on real devices, from the interaction details down to the infrastructure.

<!-- Add links: portfolio site, LinkedIn. -->

## Licence

All rights reserved. The code is published to be read and reviewed; see [LICENSE](LICENSE). Fonts and other third-party material are listed in [CREDITS.md](CREDITS.md). To report a security problem, see [SECURITY.md](SECURITY.md).
