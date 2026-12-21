# Pixel Pitch: silent sign-in with Play Games and Game Center

Status: proposed
Size: medium
Summary: Sign in without a tap using Play Games and Game Center; phase 1 (one-tap Google and Apple) is already built.

A scoping note, not built. Phase 1 (one tap with Google on Android, Apple on iPhone) is built: see
`docs/native-release.md`, "Sign in with Google and Apple".

## What it would add

Phase 1 still needs the player to tap a button. Google Play Games Services (Android) and Game Center (iOS) sign the
player in when the game opens, so a club could be saved to the cloud without the player doing anything, and a new
phone of the same kind would bring it back the same way.

## How each one works

**Play Games Services v2 (Android).**

- The SDK signs the player in at launch when they have a Play Games profile, with a manual sign-in as the fallback.
- For the server, the app calls `requestServerSideAccess` with the api's web client id and gets a one-time auth code.
  The api swaps it at Google's token endpoint (with the web client's secret, so `GOOGLE_CLIENT_SECRET` becomes
  required), then reads the player id from the Play Games REST API (`players/me`). The `EMAIL`, `PROFILE` and
  `OPEN_ID` scopes can be asked for as well. A new player may then see a consent screen, and one who declines gives
  the default scopes only.
- Player ids are now "next generation": one per game, the same on every device for that game. A separate
  `developer_player_key` is the same across one developer's games.
- The **Recall API** is Google's way to do this job: it links a Play Games profile one to one to the game's own
  account, so a reinstall or a new phone restores it. The app gets a recall session id from the SDK, and the server
  uses it to link or look up the account. Google asks for the player's consent to share that link with Google.
- Setup: a Play Games Services project in Play Console, linked to the game, with its own Android credentials (package
  name and SHA-1 again) and the api's web client as the game server credential. It stays tester-only until published.

**Game Center (iOS).**

- `GKLocalPlayer.local.authenticateHandler` at launch: iOS shows its welcome banner if the player is signed in to
  Game Center, or hands the app a sign-in screen to show or skip. Many players are not signed in to Game Center.
- For the server, `fetchItems(forIdentityVerificationSignature:)` returns a public key URL, a signature, a salt and a
  timestamp. The app sends them with the `teamPlayerID` and the bundle id. The api fetches the certificate (only from
  an Apple host, cached as its headers say), checks it chains to Apple's certificate authority, refuses an old
  timestamp, and verifies the RSA (PKCS#1 v1.5, SHA-256) signature over `teamPlayerID + bundleID + timestamp
  (UInt64, big-endian) + salt`. Developers report that Apple's documentation is thin here and that it is easy to sign
  the wrong player id.
- `teamPlayerID` is the same for the player across all of one team's games, on Apple platforms only.

## What it would take

1. **A native plugin in `@ld/native`** (Kotlin and Swift): the Play Games auth code or recall session id, and the
   Game Center identity signature. The Capacitor plugins for these platforms that I know of cover sign-in,
   leaderboards and achievements. Check whether any returns these two values before writing our own. `native:configure`
   would add the Play Games app id to the Android manifest and the Game Center entitlement on iOS, gated by a new
   `auth` flag in `app.meta.ts`.
2. **A Better Auth plugin in `@ld/backend`** with `/sign-in/play-games` and `/sign-in/game-center`. Each verifies the
   proof, finds or creates the user with an account row (`play-games` or `game-center`, the player id as the account
   id, a placeholder email since neither gives one) and sets the session. Keeping the paths under `/sign-in/` means
   the anonymous plugin's link hook runs, so guest linking (`linkGuest`, `keepAccountClub`) works as it does for email,
   Apple and Google. Integration tests: a faked Google token endpoint, and a Game Center certificate signed by a
   test-only root that production refuses, as `ADMOB_SSV_TEST_KEYS` is.
3. **The app**: after the guest session starts, ask the platform quietly and call the endpoint if the player is
   signed in. It must not swap clubs behind the player's back: link silently only before a club is founded, or when
   that platform id has no account yet. Otherwise ask, because `keepAccountClub` would replace the club on this phone
   with the account's. Decide whether a silent save pays the welcome gift (it exists to reward choosing to save).
4. **Adding a second sign-in later**: a silent account has no email, so a player who moves platforms needs a way to add
   email, Google or Apple to it in Settings (Better Auth links several sign-ins to one user).
5. **Privacy**: the policy names Google Play Games Services and Game Center and what the app receives (a player id,
   and the gamer tag or alias if shown). Play Data safety and Apple's App Privacy gain user ids, linked to the player,
   for app functionality. The Recall API adds Google's consent wording. Neither needs Apple's tracking prompt.

## Limits across platforms

- Each id belongs to one platform. A Play Games id never appears on an iPhone and a Game Center id never on Android,
  so silent sign-in only brings a club back on a new phone of the same kind.
- Moving between Android and iPhone still needs a sign-in that works on both: email today, or Google once it is
  offered on iPhone.
- A player with two clubs gets the account's club, as today.

## Size

- Play Games only: about 4 to 5 days (plugin 1.5, backend plugin and tests 1.5, app flow and Settings 1, console
  setup and testing on a phone 1).
- Game Center only: about 4 days, most of the risk in the signature check.
- Both, tested on phones: 1.5 to 2 weeks.

## Recommendation

Build neither yet. Ship phase 1 and watch `social_sign_in` (by `from`, `provider` and `linked`) against how many
guests reach the save prompt.

1. **First, Google on iPhone (about a day)**: an iOS OAuth client, its URL scheme written by `native:configure`, and
   `googleIosClientId` passed to `@ld/native/social`, which already supports it. This fixes a real gap today: a
   player who saved with Google on Android cannot open their club on an iPhone.
2. **Then Play Games, if many Android guests still never save**, through the Recall API, which exists for restoring a
   game's own account. Silent sign-in is standard on Android, and the Google button still means picking an account.
3. **Skip Game Center.** iPhone players already save in one tap with Apple (Face ID), fewer are signed in to Game
   Center, and the signature check is the riskiest code of the lot.

## Sources

- [Server-side access to Google Play Games Services](https://developer.android.com/games/pgs/android/server-access)
- [Next generation Player IDs](https://developer.android.com/games/pgs/next-gen-player-ids)
- [Recall API](https://developer.android.com/games/pgs/recall)
- [GKLocalPlayer `fetchItems(forIdentityVerificationSignature:)`](https://developer.apple.com/documentation/gamekit/gklocalplayer/fetchitems(foridentityverificationsignature:))
- [Apple Developer Forums: signature does not match the authentication request data](https://developer.apple.com/forums/thread/776555)

## From the 15 December review

Keep one-tap sign-in while measuring where saves are lost. The account's club wins today (`api/cms/game/guest-link.ts`): make the two-club case a choice the player makes before linking. Prove a guest club survives a cancelled sign-in, a reinstall brings back the intended club, and a player can move between platforms. ([review](../research/2026-12-15-main-review/report.md), section 7)
