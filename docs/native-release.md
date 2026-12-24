# Native release

From a Mac: one-time setup per app, then two commands per release. Uploading and store review stay manual.

## Environments

`APP_ENV=dev|staging|prod` (default `prod`) picks the bundle id, display name and api address from `app.meta.ts`. `.dev` and `.staging` suffixes let all three install side by side. Each bundle id is its own App Store and Play app.

The committed `ios/` and `android/` folders carry the **dev** identity. The release scripts switch to staging or prod for the build and `pnpm native:restore` switches back, so the repo never holds a prod identity.

A native build takes its api address from `environments.<APP_ENV>.apiUrl` (`VITE_API_URL` overrides it). A live native build with no address fails at build time. Links people share or get by email point at `https://<hostname>` from `app.meta.ts` (`VITE_FRONTEND_URL` overrides it, for a staging site). The build number is minutes since 2025-01-01, set once per release so the bundle and both projects agree.

## One-time setup

### Accounts

- **Apple Developer Program** (£79 / $99 a year). Put the team id (Membership details, 10 characters) in `app.meta.ts` as `appleTeamId`. In Xcode > Settings > Accounts, sign in with that Apple ID.
- **App Store Connect**: My Apps > + > New App, with the prod bundle id. Make a second app for `.staging` only if you want staging on TestFlight under its own name.
- **Google Play Console** ($25 once). Create the app. A new **personal** developer account must run a closed test with at least 12 testers for 14 days before it can publish to production. Organisation accounts are exempt. Check the current rule in Play Console.

Signing on iOS is automatic: with `appleTeamId` set, `native:configure` gives the project the team, and Xcode makes the certificate and profile and turns on the capabilities the entitlements ask for (Push, Associated Domains).

### Android signing

Play signs the app it ships with its own key (Play App Signing). You sign uploads with an **upload key**:

```bash
mkdir -p ~/keys
keytool -genkeypair -v -keystore ~/keys/<slug>-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Then create `apps/<slug>/app/android/keystore.properties`. It is gitignored; never commit it.

```properties
storeFile=/Users/<you>/keys/<slug>-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

Back up the `.jks` file and both passwords in a password manager. If the upload key is lost, Play support can reset it, but that takes days.

After the first upload, copy the **app signing key** SHA-256 from Play Console > Test and release > App integrity into `environments.prod.androidSha256` (and staging's, if you ship it). App Links need it.

### Links (Universal Links and App Links)

Set `hostname`, `appleTeamId` and each environment's `androidSha256` in `app.meta.ts`. Then:

- `native:configure` adds the associated domains entitlement and the Android intent filter.
- The web build writes `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` for all three bundle ids. A file is left out until its inputs exist.

Deploy the web app before testing a link. iOS caches the association file, so a fresh install is the reliable test.

### Push (optional)

Push goes through Firebase Cloud Messaging on both platforms.

1. **Firebase project**: console.firebase.google.com > Add project. One project can hold every environment.
2. **Apps**: in Project settings > Your apps, add an iOS app and an Android app for each bundle id you build (`uk.co.example.app.dev`, `.staging`, prod). Download each `GoogleService-Info.plist` and `google-services.json` into `apps/<slug>/app/firebase/<env>/`. They hold public identifiers, so commit them. `native:configure` checks each file matches the bundle id being built.
3. **APNs key**: Apple Developer > Certificates, IDs & Profiles > Keys > + > Apple Push Notifications service. Download the `.p8` (you only get it once). In Firebase > Project settings > Cloud Messaging > Apple app configuration, upload it with its Key ID and your team id.
4. **The app**: set `capabilities.push: true` in `app.meta.ts`, add `"@capacitor-firebase/messaging": "catalog:"` to the app's `package.json`, then:
   ```bash
   pnpm install
   APP_ENV=dev pnpm --filter <app> native:configure   # copies the files, entitlement, AppDelegate methods
   pnpm --filter <app> exec cap sync
   ```
   Commit the result.
5. **The api**: Firebase > Project settings > Service accounts > Generate new private key. Put the whole JSON, on one line, in `FIREBASE_SERVICE_ACCOUNT_JSON` on the api's Vercel project. Never commit it.
6. **Test** on a real phone: Settings > Notifications, then Send a test notification.

Server code sends with `sendPushToUser(payload, userId, { title, body, data: { path: '/notes/12' } })` from `@ld/backend`. Tapping the notification opens `data.path`. Tokens Firebase reports as dead are deleted as they are found.

### Sign in with Google and Apple (Pixel Pitch)

A guest saves their club in one tap with the account already on the phone: **Continue with Google** on Android, **Continue with Apple** on iPhone. The buttons are in the save prompt on the Club page, the crews card, the shop's "Keep your purchases safe" sheet, Settings > Cloud save, and the create-account and sign-in screens (the sign-in screen is how a player brings the club back on a new phone). The web keeps email only. The phone's own sheet hands back an identity token; the api checks its signature against Google's or Apple's published keys and its audience against the ids below, then links the guest like an email sign-in: the club moves to a new account, or the player gets the club an existing account already has.

Both are on in `app.meta.ts`, so until this is set up the api refuses to start in production, an Android build without `VITE_GOOGLE_WEB_CLIENT_ID` shows no Google button, and a production Android release refuses to build.

**Google (Android)**, in the Google Cloud console (the Firebase project will do):

1. **Google Auth Platform > Branding** (the OAuth consent screen): app name, support email, home page and privacy policy links, the authorised domain. **Audience**: External, then **Publish app**. While it says Testing, only the accounts listed as test users can sign in. The app asks only for `openid`, `email` and `profile`, so there is no verification review (uploading a logo adds a brand check).
2. **Clients > Create client > Web application**, named for the api. No origins or redirect URIs. Its client id is `GOOGLE_CLIENT_ID` on every api environment and `VITE_GOOGLE_WEB_CLIENT_ID` in every app build. Its secret is not used.
3. **Clients > Create client > Android**, one per package name and signing key. Google checks the installed app's signature against these; their client ids go nowhere.

   | Build | Package name | SHA-1 of |
   |---|---|---|
   | dev (local `assembleDebug`) | `uk.co.lewisdigital.pixelpitch.dev` | the debug key on each Mac you build on: `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android` |
   | staging | `uk.co.lewisdigital.pixelpitch.staging` | the upload key, and Play's app signing key too if staging goes through a Play track |
   | prod | `uk.co.lewisdigital.pixelpitch` | the upload key (`keytool -list -v -keystore ~/keys/pixel-pitch-upload.jks -alias upload`) **and** Play's app signing key (Play Console > Test and release > App integrity > App signing key certificate) |

   One client holds one SHA-1, so prod needs two clients.
4. No iOS client: Google is not offered on iPhone yet (see the limits below).

**Apple (iOS)**, in Apple Developer > Certificates, IDs & Profiles:

1. **Identifiers**: open the App ID of each bundle id you build (`uk.co.lewisdigital.pixelpitch`, `.staging`, `.dev`) and tick **Sign in with Apple** (Enable as a primary App ID). With `appleTeamId` set, Xcode's automatic signing turns it on the first time it signs a build with the entitlement; check it anyway.
2. The entitlement is in the committed dev project (`ios/App/App/App.entitlements`), and `native:configure` writes it for every environment while `auth.apple` is on.
3. Nothing else for now. The iPhone's sheet signs the token for the app's bundle id, so no Services ID, key or client secret is involved. Those are needed only for Sign in with Apple on the web or Android (a redirect) and for revoking Apple's tokens when an account is deleted, neither built yet. When they are: **Identifiers > + > Services IDs** (say `uk.co.lewisdigital.pixelpitch.web`, return URL `https://<api>/api/auth/callback/apple`), **Keys > + > Sign in with Apple** (download the `.p8` once, note its Key ID), then `APPLE_CLIENT_ID` is the Services ID and `APPLE_CLIENT_SECRET` a JWT signed with the key (ES256; `iss` the team id, `sub` the Services ID, `aud` `https://appleid.apple.com`), which lasts at most six months.

**The api on Vercel**, for each environment, before deploying this change:

| Variable | prod | staging | |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | the web client id | the same | required: production does not start without it |
| `APPLE_APP_BUNDLE_ID` | `uk.co.lewisdigital.pixelpitch` | `uk.co.lewisdigital.pixelpitch.staging` | required |
| `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` | unset | unset | only for a web redirect sign-in |

**The app build**: `VITE_GOOGLE_WEB_CLIENT_ID=<the web client id>` in `.env.production` (or the shell, for staging). It is public, like every `VITE_` value. iOS needs nothing.

**Check on a phone**, with a live build against an api that has the variables: as a guest with a club, Settings > Cloud save > Continue with Google (or Apple). The club stays, Settings shows the account, and the Club page offers the welcome gift. On a second phone, Sign in to the cloud with the same button brings the club back.

**When it fails**:

- *"Google sign-in did not work"* on Android: filter Logcat for `GoogleProvider`. It prints the package name and the SHA-1 the build is signed with; that pair needs an Android client. With the consent screen in Testing, the account must be a test user.
- *The api answers 401 "Invalid token"*: `GOOGLE_CLIENT_ID` is not the build's `VITE_GOOGLE_WEB_CLIENT_ID`, or `APPLE_APP_BUNDLE_ID` is not the bundle id of the build (a dev build against the staging api, say).
- *"That email already has an account"*: an email account with that address was never confirmed, and Better Auth will not hand it to Google. Once the email is confirmed, Google sign-in joins the two.

**Store and privacy**:

- Privacy policy: players can sign in with Google or Apple, and the app then receives their name, email address (or Apple's relay address) and a Google or Apple account id, used only for their account.
- Play Data safety and Apple's App Privacy: name, email address and user ids, collected, linked to the player, for app functionality and account management, not shared. Email sign-up already declares the first two; add user ids.
- Apple's guideline 4.8 holds: Sign in with Apple is on iPhone, the only platform where Apple reviews the app.
- **Not done yet**: Apple asks an app with Sign in with Apple to revoke the player's Apple tokens when they delete their account (the Sign in with Apple REST API, which needs the key above). Deletion works without it, but the app stays listed under the player's Apple ID until they remove it there. Worth doing before the first iOS review.

**Limits**: an account made with Apple opens only on an iPhone, and one made with Google only on Android (neither on the web), and such an account has no password to sign in with elsewhere. A player who moves between Android and iPhone keeps their club only if they saved it with email. Offering Google on iPhone too (an iOS client and its URL scheme in Info.plist) closes the Android-to-iPhone gap; Apple on Android needs the web redirect. Accounts with the same confirmed email join, but an Apple relay address never matches a Gmail one.

## Versions and changelogs

Each app has one version, `version` in `apps/<slug>/app/package.json`. It is the number players see in the stores and
in Settings. The api and core packages ship with the app and have no version of their own. The build number is
separate and automatic (minutes since 2025-01-01): every upload gets a new one, even of the same version.

- **Patch** (1.2.0 → 1.2.1): fixes only.
- **Minor** (1.2.0 → 1.3.0): something new for players.
- **Major** (1.2.0 → 2.0.0): a big change to how the app works, a redesign, or a save that cannot go back.

Until the first store release an app stays at 0.x. Make the first public release 1.0.0.

There are three records, from detailed to public:

| What | Where | For |
|---|---|---|
| A changeset per change | `.changeset/*.md`, until the next release | the person releasing |
| The changelog | `apps/<slug>/app/CHANGELOG.md` | the team: every change in every version |
| Store notes | `apps/<slug>/app/store-notes/<version>.md` | players: a few lines of "What's new" |

### As you work

Every change a player would notice comes with a changeset, in the same commit:

```bash
pnpm changeset          # asks which app, patch/minor/major, and a one-line summary
```

Or write the file by hand, `.changeset/<any-name>.md`:

```md
---
"@ld/app-pixel-pitch": minor
---

Training drills show what each one improves.
```

Write the summary for the team, in a sentence: what changed for the player, not how. Internal changes (tests, tooling,
refactors with no visible effect) need none. One change to two apps is one changeset that names both.

### When you release

1. `pnpm changeset version` adds up the waiting changesets: the biggest bump wins, each app's `package.json` gets its
   new version, its `CHANGELOG.md` a new entry, and the changeset files are deleted. `pnpm changeset status` shows what
   it would do first.
2. Write `store-notes/<new version>.md` from the new changelog entry. Rules and an example are in each app's
   `store-notes/README.md`: a few short plain lines, 500 characters at most.
3. Commit both: `<App> <version>: changelog and store notes`.
4. Release as below. A prod release refuses to start without the store notes, and prints them ready to paste: Play
   Console's "Release notes" (the `<en-GB>` tags included; use the languages Play shows), and App Store Connect's
   "What's New in This Version" when you submit. A first App Store version has no "What's New"; use the notes in the
   description instead if you want.
5. Once the build is in a store, tag it: `pnpm changeset tag` makes `@ld/app-<slug>@<version>` for each app whose
   version has no tag yet. Push the tags with `git push --follow-tags`.

A rejected or broken build is fixed under the same version with a new build number, unless the version already
reached players. Then it is a patch.

## Releasing

For readable crash reports, export `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` in your shell (and set `VITE_SENTRY_DSN` in the app's `.env.production.local`) before releasing. The build uploads hidden source maps under `version+build`, the same release name the app reports.

### Android

```bash
pnpm --filter @ld/app-<slug> release:android               # prod
APP_ENV=staging pnpm --filter @ld/app-<slug> release:android
```

It checks the api address (or the room server's `VITE_ROOM_URL`, for an app with a `room`) and signing files, builds, configures, syncs, runs `bundleRelease` with your upload key, prints the `.aab` path and restores `android/`. If `JAVA_HOME` and `ANDROID_HOME` are not set, it uses Android Studio's bundled Java 21 and the SDK in `~/Library/Android/sdk` (open the project in Android Studio once to install it).

Upload the `.aab` in Play Console > (app) > Test and release. Start with **Internal testing** (instant, up to 100 testers), then closed testing, then production.

### iOS

```bash
pnpm --filter @ld/app-<slug> release:ios
```

It builds, configures, syncs and opens Xcode with the release identity. In Xcode:

1. Choose **Any iOS Device (arm64)** as the destination.
2. **Product > Archive**.
3. In the Organizer: **Distribute App > App Store Connect > Upload**.

Then put `ios/` back with `pnpm --filter @ld/app-<slug> native:restore`.

The build reaches TestFlight after processing, usually within 30 minutes. Internal testers get it at once; external testers after a short beta review.

### If a release stops half way

`pnpm native:restore` puts both folders back to the committed dev identity. It runs `git checkout` and `git clean -fd` on `ios/` and `android/`, so it also throws away any hand edits and untracked files in them. The release scripts refuse to start with uncommitted changes there, so straight after a release there is nothing else to lose; at any other time, check `git status -- ios android` first.

## Store submission

**App Store Connect**: screenshots (6.9" iPhone, and 13" iPad if `tablet` is on), description, keywords, support and privacy policy URLs, App Privacy answers, age rating, and a **demo account** for the reviewer. Pick the build, add review notes, submit. Review takes about a day.

**Play Console**: the store listing, then everything under Policy > App content: privacy policy, ads, Data safety, target audience, content rating. Promote a tested build to production, optionally as a staged rollout.

## Purchases (Pixel Pitch)

1. Create the products in App Store Connect and Google Play with the ids in `config.shop.products` (`pp_starter`, `pp_league_pass`, `pp_chairman_licence`, `pp_gems_80`, `pp_gems_500`, `pp_gems_1100`, `pp_gems_2400`). The Licence is non-consumable; the rest are consumable. None is a subscription. The gem ids keep the amounts they were first named for (the packs now give 80, 550, 1,200 and 2,800): a store id can never be renamed. The Pass lasts one season and does not renew; Apple can read that as a non-renewing subscription, so say in the review notes that it is a one-season consumable that unlocks a reward track.
2. In RevenueCat, add both apps, put every product in the current offering, and set the webhook to `https://<api>/api/purchases/revenuecat` with the Authorization header `Bearer <REVENUECAT_WEBHOOK_SECRET>`.
3. Build with `VITE_REVENUECAT_IOS_KEY` and `VITE_REVENUECAT_ANDROID_KEY` (public SDK keys), `VITE_TERMS_URL`, `VITE_PRIVACY_URL` and `VITE_SUPPORT_URL` (shown in Settings > About and at the foot of the shop). A production release refuses to start without the first two. Without a RevenueCat key the shop says purchases are not available. `VITE_POSTHOG_KEY` turns on opt-in usage analytics; events from before the player answers the consent card are held in memory and sent only on a yes.
4. Test with sandbox accounts: a purchase should reach the club within a few seconds of the store's confirmation.
5. **Refunds** come as a CANCELLATION from customer support. The webhook stores what each purchase gave (`purchase-events.granted`) and a refund takes exactly that back: gems and coins may go below zero (nothing that costs them can be bought until they are earned back), the Pass and the Licence end, a Star Signing already chosen stays. A refund reversed pays the purchase again.
6. **Sandbox purchases** (TestFlight, Play licence testers, App Review) are paid like real ones and stored with `environment: SANDBOX`, so leave them out of revenue reports. Apple's reviewers buy with sandbox accounts against the production api on every submission, so refusing them would get updates rejected. `REVENUECAT_SANDBOX=refuse` on the api stops paying them if that is ever needed.
7. **A guest signing in** to an account that already has a club keeps the account's club, and the guest's club is deleted; every purchase still standing on the guest is paid into the account's club first (ledger reason `purchase-carried`).

## Rewarded ads (Pixel Pitch)

Opt-in only: an ad plays when the player taps to watch one, for a reward (double the stadium, one more arcade play, a missed Big Chance again, a pack now, a broken streak kept). League Pass holders get the same rewards with no ad. Ads are non-personalised, rated General, and there is no iOS tracking prompt. Until the steps below are done, builds use Google's test ids and show test ads only.

1. Create an AdMob account, add both apps (iOS and Android), and create one **rewarded** ad unit in each.
2. Put the two **app** ids in `admob` in `apps/pixel-pitch/app/app.meta.ts`, then `APP_ENV=dev pnpm native:configure` (it writes `com.google.android.gms.ads.APPLICATION_ID` into the Android manifest and `GADApplicationIdentifier` and Google's SKAdNetwork id into Info.plist).
3. Build with the two **ad unit** ids: `VITE_ADMOB_REWARDED_ANDROID` and `VITE_ADMOB_REWARDED_IOS` (public, not secrets). A dev build always uses test ads.
4. In each ad unit's settings, turn on **server-side verification** with the callback URL `https://<api>/api/ads/admob-ssv`, and use AdMob's "Verify URL" button: it should answer 200. The reward is paid only from this signed callback.
5. Set `ADMOB_AD_UNITS` on the api to both rewarded unit ids, comma separated. Google signs callbacks for every publisher, so without it anyone could point their own ad unit at this address; a callback from any other unit is recorded as `bad-unit` and pays nothing. Production refuses to start without it.
6. Publish `app-ads.txt` on the developer website listed in the stores (AdMob shows the line to add).
7. Set up the **privacy message** (GDPR and US states) under Privacy & messaging in AdMob. The app shows it where the law needs it, and Settings > Ads > Ad choices reopens it.
8. Update the privacy policy, and in the stores: Play Console target audience **13 and over** and **Contains ads**, Data safety (device or other ids, collected and shared for advertising, by the Google Mobile Ads SDK), and Apple's App Privacy labels to match.

A production release (`pnpm release:*`, `APP_ENV=prod`) refuses to build while `admob` or the ad unit for that platform is still one of Google's sample ids: sample ads earn nothing and never call the server, so no reward would ever be paid. A store build with no real unit hides the ad buttons rather than show them.

Locally: an api with `ADS_TRUST_CLIENT=1` pays a reward after a test ad without Google's callback (production refuses to start with it). The offline playtest build shows a two-second pretend ad.

## Store checklist

- In-app **account deletion** (done in Settings; the backend endpoint exists).
- **Restore purchases** in the shop (done in Pixel Pitch). Pixel Pitch sells no subscriptions; an app that does needs **Manage subscription** and a screen with price, period, what is included, renewal terms, and links to terms and privacy.
- **Sign in with Apple** whenever any other social sign-in is offered.
- A privacy policy, Apple's privacy labels and Google's Data safety form. Analytics is opt-in. With crash reports on (`VITE_SENTRY_DSN`), declare crash and diagnostic data, not linked to identity, collected only with consent.
- An honest age rating. Pixel Pitch sells no random item: packs bought with coins or tokens show their three players before the buy (`packOffer` in `core`), and the League Pass does not skip the ad for the pack bonus, so nothing money can reach is a surprise. That points to **paid random items / loot boxes: no**, but get a written answer from the PEGI helpdesk or the Games Rating Authority first: the Pass still holds more shelf packs and a longer token tray, and the shelf's packs are random. Answer **in-app purchases: yes** and **ads: yes** in both questionnaires (Apple's new age-rating questions are due by 12 January 2027). Odds for the random packs are on the Packs screen.
- **Account deletion from the web**: Play also asks for a web address where someone can ask for their account to be deleted without the app. Until there is a page for it, a support address on the privacy policy that says "email us to delete your account" is accepted.
- **No exact alarms**: alerts are scheduled inexact, and `native:configure` strips `SCHEDULE_EXACT_ALARM`, which the notifications plugin asks for and Play allows only for alarm and calendar apps.
- **Build tools**: App Store uploads need Xcode 26 (iOS 26 SDK) since 28 April 2026. Google Play needs target API 36 for new apps and updates from 31 August 2026 (already set in `variables.gradle`).
- Permission wording: the defaults name the app but are generic. Write the real reason in `usage` in `app.meta.ts` before review.
- The iOS privacy manifest (`ios/App/App/PrivacyInfo.xcprivacy`, written by `native:configure`) covers the baseline plugins. A new plugin that uses a "required reason" API needs its reason added there.
- Export compliance is answered in `Info.plist` (standard HTTPS only), so uploads do not ask.

## Release builds hold no development code

Mock data, playtest tools, a mock clock, fault injection and test rewards are for development, tests and the playtest APK. Three things keep them out of what players get:

- **The data mode.** A build needs `VITE_DATA_MODE=live`, or `VITE_ALLOW_MOCK_BUILD=1` for a mock build that is never deployed (`@ld/config-vite`).
- **Dropped at build time.** An app picks its mock or live api with `import.meta.env.VITE_DATA_MODE`, a constant the build folds, so a live build keeps only the live one. A module-level side effect in mock code (a `window` hook, a store subscription) keeps the module in anyway, so guard each one: `if (import.meta.env.VITE_DATA_MODE !== 'live' && typeof window !== 'undefined') { ... }`.
- **Checked in the output.** An app lists strings found only in its development code as `devOnly` in `vite.config.ts` (a `window` hook's name, a playtest tool's label). A live build that still holds one fails, naming the file. Pixel Pitch lists its mock clock, playtest and fault hooks and its playtest tools.

On the server, `ALLOW_TIME_TRAVEL` (the `X-Debug-Now` clock) and `ADS_TRUST_CLIENT` refuse to start in production (`@ld/backend` env checks).

## Checks on a device

Playwright emulates a browser, not the native shell. Before each release, on a phone:

- Sign in, sign out, delete account.
- As a guest with a club: Continue with Google (Android) or Apple (iPhone). The club stays and the welcome gift appears.
- The keyboard does not cover the focused field; Android back steps through history and exits only at the root.
- A link on the website opens the app on the right screen.
- Push, if on: allow, send a test, tap it.
- Purchases in the sandbox, and restore.
- Leaving the app mid-save and coming back: the write is there.

## Running locally

Build against the api on your machine, then open the native project or run it from the command line:

```bash
APP_ENV=dev VITE_DATA_MODE=live pnpm --filter <app> build:native     # api address from app.meta.ts (localhost:3001)
APP_ENV=dev pnpm --filter <app> exec cap sync
```

- **iOS simulator:** reaches the Mac at `localhost`. Xcode needs the iOS platform matching its SDK (Xcode > Settings > Components, or `xcodebuild -downloadPlatform iOS`).
- **Android emulator:** run `adb reverse tcp:3001 tcp:3001` so the emulator's `localhost:3001` is the Mac's. Gradle needs Java 21; Android Studio's bundled one works: `JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`. Plain http to `localhost` is allowed in debug builds only (`android/app/src/debug/res/xml/network_security_config.xml`); release builds are https-only.
- Start the api with `ALLOW_TIME_TRAVEL=1` to skip ahead with the `X-Debug-Now` header in tests.

## Offline playtest build (Android)

For trying the game on a phone with no server. The mock data mode runs the same rules from `core` on the device and keeps the club in `localStorage` (`VITE_MOCK_PERSIST=1`). It hides the cloud and offline UI and adds playtest tools to Settings:

- start the next day or skip ahead
- pretend shop purchases (League Pass, gem packs, a starter bundle)
- top-ups (energy, coins, tokens, packs, goals, Pass XP)
- a club reset

Never ship it.

```bash
APP_ENV=dev VITE_DATA_MODE=mock VITE_ALLOW_MOCK_BUILD=1 VITE_MOCK_PERSIST=1 pnpm --filter <app> build:native
APP_ENV=dev pnpm --filter <app> exec cap sync android
cd apps/<slug>/app/android && ./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

Install with `adb install -r app-debug.apk`, or copy the file to the phone and open it (allow installs from that app). Installing a newer build with `-r` keeps the club.

## Workflows

- `native.yaml` builds unsigned apps on native changes: Android for the apps a pull request affects, and the iOS simulator on `main` or by hand. Each app's Gradle downloads are cached between runs, so a build rarely needs Maven Central.
  - A pull request can use its own caches and `main`'s, not another pull request's. `main` only saves a cache when it builds, and GitHub deletes one that nothing has used for seven days. If pull requests keep starting without one, run **Native builds** by hand on `main`: it builds every app.
  - A build with no cache can still fail with `429 Too Many Requests` from `repo.maven.apache.org`. Nothing is wrong with the change: re-run the failed job.
- `release-native.yaml` (manual) is a CI alternative to the release scripts. It has never been run, and its header lists what it needs and what will likely need fixing first.
