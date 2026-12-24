# Mobile architecture

How one React and TypeScript codebase per product becomes an installable PWA, an iOS app and an Android app, and how several products share native, offline and UI code without depending on each other.

For the rules every screen follows see [mobile UX](mobile-ux.md). For adding a plugin see [native apps](native.md). For releasing see [native release](native-release.md).

- [One codebase, three targets](#one-codebase-three-targets)
- [How products share code without coupling](#how-products-share-code-without-coupling)
- [The `@ld/native` layer](#the-ldnative-layer)
- [Platform fallbacks](#platform-fallbacks)
- [What each app actually uses](#what-each-app-actually-uses)
- [From a tap to a device capability](#from-a-tap-to-a-device-capability)
- [Lifecycle, connectivity and offline writes](#lifecycle-connectivity-and-offline-writes)
- [Authentication and secure storage](#authentication-and-secure-storage)
- [Notifications, purchases and haptics](#notifications-purchases-and-haptics)
- [Safe areas, keyboard and native feel](#safe-areas-keyboard-and-native-feel)
- [Scaffolding a new app](#scaffolding-a-new-app)

## One codebase, three targets

Each client is a Vite + React app. The same `src/` is built twice:

| Target | Build | What changes |
| --- | --- | --- |
| Web (PWA) | `pnpm --filter <app> build` | Service worker and install prompt on (`@ld/pwa`). Auth is the session cookie through a same-origin `/api` rewrite. |
| iOS and Android | `pnpm --filter <app> build:native`, then `cap sync` | `VITE_BUILD_TARGET=native`. The service worker module is replaced by a stub. Auth is a bearer token kept in the Keychain or Keystore. The api address is absolute. |

One file, `app.meta.ts`, is the identity for all three: name, bundle id, hostname, orientation, tablet support, sign-in methods and native capabilities. It is read by the web manifest ([`config-vite`](../packages/config-vite/src/index.ts)), the Capacitor config ([`config-capacitor`](../packages/config-capacitor/src/index.ts)), the native project generator ([`tooling/native/configure.ts`](../tooling/native/configure.ts)) and, for sign-in methods, the app's backend. So the screens, the server and the native projects cannot disagree about what the app is.

`resolveIdentity` ([`identity.ts`](../packages/config-capacitor/src/identity.ts)) turns `APP_ENV=dev|staging|prod` into a separate bundle id (`.dev` and `.staging` suffixes) and api address, so all three builds install side by side on one phone.

```ts
// apps/template/app/capacitor.config.ts
const identity = resolveIdentity(appMeta, process.env.APP_ENV)

export default createCapacitorConfig({
  appId: identity.appId,
  appName: identity.name,
  backgroundColor: appMeta.backgroundColor,
  hostname: identity.hostname,
  capabilities: identity.capabilities,
  apiUrl: process.env.VITE_API_URL?.trim() || identity.apiUrl,
})
```

## How products share code without coupling

The [monorepo diagram in the README](../README.md#architecture) shows the layers: products in `apps/`, client and server packages, pure helpers in `@ld/utils`, and build config and tooling around them.

The boundaries that keep products independent:

- **Apps own product; packages own mechanism.** Routes, screens, themes, copy, game rules, collections, push handling, deep-link targets and which writes are queued live in the app. Storage, the outbox, the shell, dialogs, native wrappers and the backend factory live in packages. A package never imports from `apps/` (enforced, see below).
- **Packages are themed, not styled.** Shared components use DaisyUI tokens (`bg-primary`, `rounded-box`) and CSS variables the app's theme sets (`--font-display`, `--ld-slant`), never colours. `ConfirmDialog`, `SettingsGroup` and toasts are used by all five apps, and each looks native to its own theme (pixel type in Pixel Pitch, rounded type in Brick Car).
- **Opt-in by entry point.** `@ld/native` has 19 subpath exports; `@ld/utils` has one per helper. An app that never imports `@ld/native/purchases` never bundles RevenueCat.
- **Each product has its own backend and database.** `@ld/backend`'s `createAppBackend` gives every api the same accounts, privacy model, actions and purchases, but no two products share data. See [backend](backend.md#why-one-backend-per-app).
- **Rules are checked, not just written.** The [architecture check](../tooling/architecture-check/architecture-check.sh) runs in every workspace on every pull request.

Inside an app the import direction is `pages → features → shared packages`. A feature never imports another feature, and shared folders (`components`, `hooks`, `lib`) never import features or pages. Both a lint rule (`@ld/config-eslint`) and the architecture check enforce it, the latter resolving relative `../` paths so the rule cannot be stepped around.

## The `@ld/native` layer

`@ld/native` is the only package allowed to import a Capacitor plugin. Apps call typed functions and hooks; they never see a plugin.

```bash
# tooling/architecture-check/architecture-check.sh (client apps)
PLUGIN_IMPORT="(from |import\\(|import )['\"](@capacitor/|@capacitor-community/|@capacitor-firebase/|@capacitor-mlkit/|@capawesome|@capgo/|@aparajita/|@revenuecat/|capacitor-)"

scan "Capacitor imported directly in app code (use @ld/native instead)" \
  "$PLUGIN_IMPORT" src
```

The same pattern is checked across `packages/`, excluding only `native` and `config-capacitor`. The one documented exception is Sentry's Capacitor SDK, allowed only in `@ld/telemetry` and checked separately.

Apps still list the plugins they use in their own `package.json`, because `cap sync` links native code from the app's manifest. `@ld/native` declares them as peer dependencies, the opt-in ones as optional.

### Baseline and opt-in plugins

**Baseline** plugins need no permission prompt and no store privacy answer until called, so every app declares them: app, browser, clipboard, device, filesystem, haptics, keyboard, network, preferences, secure storage, share, splash screen, status bar, in-app review, keep awake, app update, background task and badge.

**Opt-in** plugins need a permission string, an entitlement or a config file. An app turns one on in `app.meta.ts`:

```ts
// apps/pixel-pitch/app/app.meta.ts
capabilities: {
  push: false,
  location: false,
  biometrics: false,
  barcode: false,
  audio: false,
  filePicker: false,
  ota: false,
  // Rewarded ads the player chooses to watch (docs/native-release.md, "Rewarded ads").
  ads: true,
},
```

[`native-features.ts`](../tooling/native/lib/native-features.ts) maps each capability to its entry point and plugin, and `checkCapabilityPlugins` fails `native:configure` if a capability is on without its plugin, or a plugin is declared with its capability off. `native:configure` then writes the iOS and Android permissions, entitlements and Info.plist keys through Trapeze, so no app edits its native projects by hand.

| Capability | Entry point | Plugin |
| --- | --- | --- |
| `push` | `@ld/native/push` | `@capacitor-firebase/messaging` |
| `location` | `@ld/native/location` | `@capacitor/geolocation` |
| `biometrics` | `@ld/native/biometrics` | `@aparajita/capacitor-biometric-auth` |
| `barcode` | `@ld/native/barcode` | `@capacitor/barcode-scanner` |
| `audio` | `@ld/native/audio` | `@capacitor-community/native-audio` |
| `filePicker` | `@ld/native/file-picker` | `@capawesome/capacitor-file-picker` |
| `ota` | `@ld/native/updates` | `@capgo/capacitor-updater` |
| `ads` | `@ld/native/ads` | `@capacitor-community/admob` |
| `speech` | `@ld/native/speech` | `@capacitor-community/text-to-speech` |

Opt-in entry points are imported lazily from code that only runs when the capability is on, so an app without push never downloads Firebase. The shared push registration (`@ld/native/push-registration`, which each app wires up in a few lines) does this:

```ts
// packages/native/src/push-registration.ts
const loadPush = () => import('./push')
```

## Platform fallbacks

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

Each wrapper decides once what the web should do, and returns a union the screen can act on instead of throwing. What the code does today:

| Function | iOS and Android | Web |
| --- | --- | --- |
| `impact`, `notification` ([haptics.ts](../packages/native/src/haptics.ts)) | Capacitor Haptics | `navigator.vibrate` where it exists; silently nothing elsewhere |
| `shareImage` ([share-image.ts](../packages/native/src/share-image.ts)) | Writes to the cache directory, shares the file uri | Web Share with files if `canShare` allows, otherwise downloads the image |
| `takePhoto` ([camera.ts](../packages/native/src/camera.ts)) | Camera | Camera through the PWA element when registered, otherwise the photo picker |
| `createCredentialStorage` ([credential-storage.ts](../packages/native/src/credential-storage.ts)) | Keychain / Keystore | Throws by design: the web uses an HTTP-only cookie |
| `enablePush` ([push.ts](../packages/native/src/push.ts)) | Firebase Messaging (APNs on iOS) | `{ permission: 'unsupported' }` |
| `rescheduleLocalNotifications` ([local-notifications.ts](../packages/native/src/local-notifications.ts)) | Local notifications | No-op, returns `[]` |
| `configurePurchases`, `loadPurchaseOptions` ([purchases.ts](../packages/native/src/purchases.ts)) | RevenueCat | `false` and `[]`, so the shop shows nothing to buy |
| `requestTilt`, `watchTilt` ([tilt.ts](../packages/native/src/tilt.ts)) | Browser `DeviceOrientationEvent` in the web view | The same: one implementation everywhere, with the iOS permission prompt from a tap |
| `readOnlineHint` ([network.ts](../packages/native/src/network.ts)) | Capacitor Network | Same plugin's web implementation; assumes online if it fails |

Results are deliberately specific. `PurchaseResult` is `'purchased' | 'cancelled' | 'pending'`, because Apple's Ask to Buy and slow Google Play payments are neither a success nor a failure, and treating them as a failure invites a second tap. `isCancellation` normalises the different ways plugins report a dismissed sheet, so closing a picker is never shown as an error.

Permission prompts are asked from a button, after explaining why, and the functions say so in their doc comments: iOS never asks twice, and a prompt on first launch is mostly declined.

## What each app actually uses

From the imports in each app's `src/` and each `app.meta.ts`. **Used** means an app calls it; **Wired, off** means the app has the code path but the capability is switched off; **Available** means `@ld/native` wraps it, it is type-checked and declared, but no app calls it yet.

| Feature | Template | Pixel Pitch | Undisclosed Fee (all editions) | Muddle Club | Brick Car | Gym | Skirting Board GP | Treble Top |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Platform checks, splash, status bar | Used | Used | Used | Used | Used | Used | Used | Used |
| App state (pause, resume) | Used | Used |  | Used | Used | Used | Used | Used |
| Network status | Used | Used | Used |  |  | | | Used |
| Deep links, Android back button | Used | Used | Used | Used |  | Back button | Back button | Back button |
| Haptics through the app's preference | Used | Used | Used | Used | Used | Used | Used | Used |
| Share (text and links) | Used | Used | Used | Used |  | | | Used |
| Share an image | | | Used | | | | | Used |
| Secure credential storage | Used | Used | Used |  |  | | | Used |
| In-app browser, file export | Used | Used | Used |  |  | File export | | Used |
| Keep screen awake | | Used |  | Used |  | Used | | |
| Clipboard | | Used |  | Used |  | | | Used |
| Orientation lock | | | | | Used | | Used | Used |
| Tilt (motion sensor) | | | | Used |  | | | |
| Finish writes in the background | Used | | | | | | | |
| Apple and Google sign-in | | Used | | | | | | |
| In-app purchases (RevenueCat) | | Used | | | | | | Used |
| Local notifications | | Used | | | | Used | | |
| Rewarded ads (AdMob) | | Used (capability on) | | | | | | |
| Speaking aloud (text to speech) | | | | | | | | Used (capability on) |
| Push (FCM) | Wired, off | Wired, off | Wired, off | | | | | |
| Live updates (OTA) | Wired, off | Wired, off | Wired, off | Wired, off | | | | |

**Available, not yet used by any app:** camera and photo picker, location, biometrics, barcode scanning, native audio, file picker, store review prompt, store update check, app badge, device summary.

Muddle Club has no Capacitor native projects committed yet; it runs as a PWA. Brick Car, Gym, Skirting Board GP and Treble Top declare only the plugins they call (`minimalNative: true`). No app has been published to the App Store or Google Play; the [release workflow](../.github/workflows/release-native.yaml) is written but notes that it has not been run.

## From a tap to a device capability

Sharing a league card in Undisclosed Fee, end to end. The hook is [`use-share-who-played.ts`](../apps/undisclosed-fee/client/src/hooks/use-share-who-played.ts); the native work is [`share-image.ts`](../packages/native/src/share-image.ts).

```mermaid
sequenceDiagram
  actor Player
  participant Screen as League screen
  participant Hook as useShareWhoPlayed
  participant Query as TanStack Query
  participant Card as who-played-card (canvas)
  participant Native as @ld/native shareImage
  participant OS as Share sheet

  Player->>Screen: Taps "Share"
  Screen->>Hook: share()
  Note over Hook: Ignores a second tap while sharing
  Hook->>Query: fetchQuery(table, staleTime 10s)
  Query-->>Hook: League table (cache or network)
  Hook->>Card: Draw card with invite link
  Card-->>Hook: PNG Blob
  Hook->>Native: shareImage({ blob, filename, title, text })
  alt iOS or Android
    Native->>Native: Filesystem.writeFile to Cache
    Native->>OS: Share.share({ files: [uri] })
  else Browser can share files
    Native->>OS: navigator.share({ files })
  else No file sharing
    Native->>Native: Download the PNG
  end
  OS-->>Native: Done or dismissed
  Native-->>Hook: 'shared' | 'cancelled' | 'downloaded' | 'unavailable'
  Hook-->>Screen: Toast only for 'unavailable' or an error
```

The consuming code is short because the platform decisions are made once:

```ts
// apps/undisclosed-fee/client/src/hooks/use-share-who-played.ts
const table = await client.fetchQuery({ queryKey: gameKeys.table(leagueId, 'today'), queryFn: () => gameApi.table(leagueId, 'today'), staleTime: 10_000 })
const card = whoPlayedCard(table, inviteUrl(table.league.inviteCode))
const blob = await drawWhoPlayedCard(card)
const outcome = await shareImage({ blob, filename: 'undisclosed-fee.png', title: card.leagueName, text: whoPlayedText(card) })
if (outcome === 'unavailable')
  toast.push('Sharing is not available here', 'info')
```

## Lifecycle, connectivity and offline writes

The template wires the native runtime once, in [`App.tsx`](../apps/template/app/src/app/App.tsx):

```tsx
export function NativeRuntime() {
  const navigate = useNavigate()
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
  // ...
}
```

- **One native listener, however many components ask.** `useAppState`, `useNetworkStatus` and `useKeyboard` sit on [`createSharedSubscription`](../packages/native/src/shared-subscription.ts), a reference-counted start and stop that runs in order. React Strict Mode's mount, unmount, mount leaves exactly one plugin listener, and the snapshot is read through `useSyncExternalStore`.
- **Deep links** ([`use-deep-links.ts`](../packages/native/src/use-deep-links.ts)) handle Universal Links, App Links and custom schemes. The link that launched the app is handed to the first mounted caller only, so a remount after sign-in never navigates there again. `buildAppLinkFiles` writes the `apple-app-site-association` and `assetlinks.json` files from `app.meta.ts`.
- **Connectivity** is read through `useNetworkStatus`. The architecture check fails any `navigator.onLine` in app code, because it reports "online" on a captive Wi-Fi and the plugin's events are what the app reacts to.
- **Offline writes** go through the [`@ld/offline`](../packages/offline/src/outbox.ts) outbox: stored in IndexedDB before the request is sent, replayed in order, never dropped for being offline. See [PWA and offline](pwa-offline.md) and the [deep dive](engineering-highlights.md#1-a-write-ahead-outbox-that-never-loses-or-reorders-a-write).
- **Every screen renders without the network**: a persisted TanStack Query cache (IndexedDB, 24 hours, scoped per project and user) gives cached data, a pending state or an empty state.

## Authentication and secure storage

```ts
// apps/template/app/src/lib/api/client.ts
export const { getApi, onSessionLost } = createAppApi(() => {
  const native = isNativePlatform()
  return { baseUrl: getEnvConfig().VITE_API_URL, mode: native ? 'token' : 'cookie', tokenStorage: native ? credentialStorage : undefined }
})
```

`createAppApi` ([`app-api.ts`](../packages/api-client/src/app-api.ts)) builds the client once, on first use, and ends the session on any 401.

- **Web**: Better Auth's HTTP-only session cookie, through a same-origin `/api` rewrite on Vercel, so no token is reachable from JavaScript.
- **Native**: the session token in the Keychain or Keystore (`@aparajita/capacitor-secure-storage`), sent as a bearer token. `createCredentialStorage` refuses to run on the web.
- **Enforced**: the architecture check fails `localStorage.setItem` with a token, auth or session key in app code, and any `VITE_` variable named like a secret.
- **Account switches**: the outbox checks `ownsSession()` before every request, so a sign-out while writes are queued never sends one user's writes with the next user's credentials. They stay parked under their owner.
- **Social sign-in** (Pixel Pitch): Apple on iOS, Google on Android, each returning an ID token the backend verifies. The plugin is loaded on first use.

## Notifications, purchases and haptics

**Local notifications** ([`local-notifications.ts`](../packages/native/src/local-notifications.ts)) are rebuilt from app state on pause and after each sync, never patched. A pure policy in [`@ld/utils/notifications/policy`](../packages/utils/src/notifications/policy.ts) applies quiet hours (which may span midnight), a daily cap ranked by priority and the player's enabled types. The server uses the same policy for push, so the phone and the server never disagree about what is allowed. Alarms are scheduled inexact on purpose: exact alarms need an Android permission Google Play only grants to alarm and calendar apps.

**Push** ([`push.ts`](../packages/native/src/push.ts)) registers an FCM token with the backend's `/actions/push/register` and routes a tapped notification's `path` to the router. It is wired in three apps and switched off in all of them until Firebase projects exist.

**Purchases** ([`purchases.ts`](../packages/native/src/purchases.ts)) wrap RevenueCat. The purchaser is identified with the backend user id, because the server's webhook grants by that id; the client only asks, and the server's [purchase ledger](../packages/backend/src/purchases/ledger.ts) decides.

**Haptics** go through one switch per app, never through `impact()` from a screen (the architecture check enforces this):

```ts
// apps/template/app/src/lib/feedback/haptics.ts
export const haptics = createHapticsPreference('template-haptics')
```

```tsx
// apps/template/app/src/app/App.tsx
// Buttons sink when pressed and tick under the thumb (switch in Settings).
useNativeFeel(haptics)
```

[`createHapticsPreference`](../packages/native/src/haptics-setting.ts) installs one capturing click listener that ticks for buttons, links, tabs and options, skipping disabled controls and anything inside `[data-haptics="none"]`. `countdownBeat` builds from light to heavy over a countdown's last ten seconds, by strength rather than duration, because iOS offers three strengths and no durations.

## Safe areas, keyboard and native feel

- **Safe areas**: [`safe-area.css`](../packages/mobile-ui/src/safe-area.css) defines `--safe-top/bottom/left/right`, reading Capacitor's Android values first (older Android WebViews report `env()` as 0 edge to edge) and `env()` elsewhere. Raw `env(safe-area-inset-*)` and `100vh` fail the architecture check.
- **Keyboard**: [`MobileShell`](../packages/mobile-ui/src/shell.tsx) is sized to `var(--ld-visible-height, 100dvh)`. [`useVisibleViewport`](../packages/react-utils/src/visible-viewport.ts) sets that variable from the visual viewport only while a text field has focus, debounced to one animation frame, so Safari on iPhone ends the screen at the keyboard and pinch zoom never resizes the app. On iOS the native build shrinks the web view with the keyboard (`keyboardResize: 'native'`), as Android already does.
- **Fields above the keyboard**: a field with suggestions is docked at the bottom with `Combobox placement="above"`, which also reverses the arrow keys so they follow the list as drawn.
- **Native feel**: [`native-feel.css`](../packages/mobile-ui/src/native-feel.css) removes rubber-band scrolling, the long-press callout and text selection on controls, the 300 ms tap delay and iOS zoom-on-focus (inputs never below 16px), while keeping text inputs selectable.
- **Back and navigation**: `useBackButton` maps Android's hardware back to the router; Home sits after Back on every off-home screen because playtesters got lost several screens deep.

## Scaffolding a new app

```bash
pnpm create:app -- --name "My App"                 # dry run: prints every file it would create or change
pnpm create:app -- --name "My Game" --kind game --write --native
```

[`create-app`](../tooling/create-app/create-app.ts) copies the template's `app`, `api` and `brand`, renames the packages, writes a fresh `app.meta.ts` with every capability off, gives the api its own database, and registers the app in [`apps.config.json`](../tooling/apps/apps.config.json) with a bundle budget. A game also gets a `core` package and an `art` folder. With `--write` it installs and draws placeholder icons; with `--native` it adds the iOS and Android projects and configures them. The scaffolder has its own tests ([`scaffold.spec.ts`](../tooling/create-app/lib/scaffold.spec.ts)).

Icons, favicons, store images and launch screens are drawn from code in `apps/<slug>/brand/build.ts` (text outlined with opentype.js, rasterised with sharp), then installed into the web `public/` folder and the native projects. See [logos and icons](brand.md).
