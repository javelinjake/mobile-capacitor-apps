# The Queue: what only you can do

The game's finished and plays from Start to After the ending. Everything here needs an account, a real phone, a recording studio or your say-so.

## Before anybody can buy it

1. **Check the name.** "The Queue" hasn't had a trademark check, and Apple won't take a name another app already has. Do this first: changing it later means new icons and a new app ID.
2. **Read the clerk's ending to two people** who haven't seen it. The spec asks for this, and it hasn't been done.
3. **Shorten the subtitle for Apple.** "An incremental game about waiting" is 33 characters and Apple allows 30. "An incremental about waiting" fits.
4. **Store accounts.** An Apple Developer account and a Google Play one. A personal Google account opened after 13 November 2023 needs 12 testers for 14 days in a row before it can release.
5. **Add the app to both stores** as `uk.co.lewisdigital.thequeue`. It can't be changed once it's in a store.
6. **Make the £2.99 product in both stores:** one payment, kept for good (Apple calls it non-consumable). Any product ID will do.
7. **Set up RevenueCat.** Add both apps, make an entitlement called exactly `the_rest`, give it both products, and put them in the current offering. The game shows whatever price the store gives.
8. **Write two web pages:** a privacy policy and terms. Both stores want the first.
9. **PostHog, if you want the counts.** Make a project in the EU, switch on "Discard client IP data", and copy its key. With no key there's no switch, and nothing's ever sent.
10. **Fill in the store forms.** The words, pictures and privacy answers are in `apps/the-queue/app/store/`.

Put the keys and addresses in `apps/the-queue/app/.env.production.local`, which Git ignores:

```
VITE_REVENUECAT_IOS_KEY=
VITE_REVENUECAT_ANDROID_KEY=
VITE_POSTHOG_KEY=
VITE_PRIVACY_URL=https://
VITE_TERMS_URL=https://
VITE_SUPPORT_URL=https://
```

A release won't build without the RevenueCat keys, or with the pretend shop.

## Sounds to replace

All four are stand-ins made from arithmetic. Record or buy these, put them in `apps/the-queue/app/src/assets/sounds/`, and name them in `RECORDINGS` at the top of `src/lib/sounds/sounds.ts`.

| Sound | What it needs to be | Length |
| --- | --- | --- |
| `shuffle` | A few feet moving up a few inches | About half a second |
| `tut` | One person, tutting | About half a second |
| `urn` | A tea urn coming to the boil and stopping | 2 to 3 seconds |
| `stamp` | One loud thump. The only big sound in the game | Under a second |

## Running it on an iPhone

I can't build for iPhone from here, because that needs a Mac with Xcode. The project's ready but hasn't been compiled. On your Mac, from the repo:

```bash
git fetch origin && git checkout claude/sleepy-bohr-1cz4on
pnpm install
APP_ENV=dev VITE_DATA_MODE=mock VITE_ALLOW_MOCK_BUILD=1 pnpm --filter @ld/app-the-queue build:native
APP_ENV=dev pnpm --filter @ld/app-the-queue exec cap sync ios
pnpm --filter @ld/app-the-queue exec cap open ios
```

In Xcode, plug the phone in, pick your team under Signing & Capabilities, and press Run. GitHub also compiles it for iPhone once this is on `main`.

## Releasing

Each version needs its "What's new" text in `store-notes/<version>.md` first. `docs/native-release.md` covers signing.

```bash
pnpm --filter @ld/app-the-queue release:android   # a signed file for Google Play
pnpm --filter @ld/app-the-queue release:ios       # opens Xcode, ready to archive
```

## To try on real phones

A computer can't check these.

- [ ] A test purchase and a restore, on an iPhone and an Android phone
- [ ] Delete the app, install it again and press Restore purchase
- [ ] The coast stays smooth on a four-year-old phone
- [ ] A phone call stops the game and the sound, and both come back
- [ ] The iPhone's silent switch silences it
- [ ] The reminder arrives, twice a day at most and never at night
- [ ] The buzz for a tap and the thump for the stamp feel right
- [ ] The ticket shares to Messages, WhatsApp and Photos
- [ ] The biggest text size on both phones
- [ ] The whole game with VoiceOver, then with TalkBack
- [ ] The ending with the sound on, in a quiet room

## Where the documents disagreed

- **`simulate.js` isn't in the repo,** or anywhere else I could look. The test checks all 11 players against the table in the spec instead. If you find the file, put it in `docs/the-queue/` and the two can be compared.
- **The spec doesn't say when some players play or what they pick,** so I chose. "Halfway" means a rumour worth 1.35. "Any old order" means the middle of the three on sale. The ones who play in short goes start at 8, 1, 6 and 11 (ten minutes), every two and a half hours from 8 (five minutes), or at 8 each evening (half an hour).
- **All 11 finish within 5% and on the right day.** The furthest out is "any old order", 3.9% slow. The table's longest waits don't all match, and no test checks those.
- **The purchase design says 14 upgrades.** The game shows how many are really left.
- **The rumour screen says "Wait, and it'll be worth more".** At 1.5 it can't be, so it stops saying it.
- **The design tells prices you can afford from ones you can't by colour alone.** The access list doesn't allow that, so the ones you can't have an outline.

## What changed after you played it

- **A tap brings at least one person.** The spec says a third of one, which nobody could see. The main player still takes 4 hours 57, and all 11 are still within 5%.
- **A tap that's too soon waits its turn,** where it used to be ignored. It's still one a second.
- **You're in the picture,** selling tea from a table. The designs don't show you, so every queue screen now differs from its design there.
- **Each upgrade shows what it does:** ×2 or ×1.5, under its icon.

The notes are in `docs/products/the-queue/playtests/2026-12-29.md`.

## Words I added

None of these are in the spec. Change any you don't like.

| Where | Words |
| --- | --- |
| Coming back, on a doorstep | They've reached the corner / the high street / the bypass / the beach / the ferry / the front (the design has the beach) |
| The first screen | You join the back, and sell them tea. |
| Outside the door | You sell them tea. (before "Say it, and more people join") |
| Over your head | You. +1 joined. They've stopped. Wave them on. |
| On your table | TEA |
| Settings | Vibration |
| Reminders refused by the phone | Notifications are off for The Queue. You can switch them on in your phone's settings. |
| The purchase | Asking the store. Try again. Couldn't reach the store. Try again when you've got signal. |
| After buying | Thank you. The rest is open. |
| When a parent has to agree | Somebody else has to say yes to that first. The rest will open by itself when they do. |
| When buying fails | That didn't go through. Try again, or press Restore purchase if you've already paid. |
| Restoring | Found it. The rest is open. There's nothing to restore on this store account. |
| Privacy | Everything on that page |
| Sharing the ticket | Saved your ticket as a picture. That didn't share. Try again in a moment. |
| Saving it to Photos on an iPhone | So your ticket can be saved to your photos. |
| Credits | Made the game (under Lewis Digital) |
| A save that won't open | Update the app. Your save can't be read. And a line under each. |
| Screen readers only | You can't afford anything yet. More people. More money. Short descriptions of the pictures. |
| The store page | The long description and the shorter subtitle |

## Every check, and what proves it

| Check | Proved by |
| --- | --- |
| All 11 players finish within 5% of their times | `core/tests/players.spec.ts` |
| Nothing more grows after eight hours away | `core/tests/away.spec.ts` |
| A week forward on the clock gives eight hours, once | `app/tests/unit/session.spec.ts` |
| Setting it back takes nothing away | `app/tests/unit/session.spec.ts` |
| A rumour never drops you to an earlier place | `core/tests/rumours.spec.ts` |
| A rumour can't be spread twice, or after moving on | `core/tests/rumours.spec.ts` |
| Everything up to the coast works without buying | `core/tests/growing.spec.ts`, `app/tests/e2e/shop.spec.ts` |
| Nobody who's bought it sees that screen again, offline too | `app/tests/unit/shop.spec.ts`, `app/tests/e2e/shop.spec.ts` |
| Restarting keeps the ticket and the purchase | `core/tests/save.spec.ts`, `app/tests/e2e/ending.spec.ts` |
| Closing the app in the ending brings you back to the same moment | `app/tests/e2e/ending.spec.ts` |
| The same start gives the same game twice | `core/tests/growing.spec.ts` |
| Fast and slow phones end in the same place | `core/tests/players.spec.ts` |
| An older save still opens | `core/tests/save.spec.ts` |
| Buying, deleting and restoring opens everything | `app/tests/unit/shop.spec.ts`, with a stand-in for the store. The real one's on the list above |
| 200 people on screen at most, and smooth at the coast | `app/tests/unit/scene.spec.ts`, `app/tests/e2e/scenes.spec.ts` |
| The access list, with sound and movement off | `app/tests/e2e/access.spec.ts` |
| Nothing leaves the phone, and what's typed is never counted | `app/tests/e2e/shop.spec.ts`, `app/tests/unit/counts.spec.ts` |
| Start to After the ending in one go | `app/tests/e2e/start-to-finish.spec.ts` |
| No pretend shop in a release | `packages/config-vite/tests/vite-config.spec.ts` |

Pictures of all 15 screens are in `pictures/`, named the same as their designs in `designs/`.
