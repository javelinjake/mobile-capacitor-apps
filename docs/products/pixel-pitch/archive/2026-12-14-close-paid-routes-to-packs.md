# Close the routes from paid money to random packs

Status: built
Size: small
Summary: Packs are never sold, but money can still reach random packs four indirect ways, which PEGI may rate as paid random items (age 16).

## Why

No pack is sold for money or gems, and the premium pass track holds no packs (the shop schema says every product pays things the player can see before paying). The 12 December research ([report](../research/2026-12-12-gameplay-and-growth/report.md), "Money still reaches packs" and the compliance notes) found four indirect routes. PEGI's definition of paid random items covers items "exchanged for an in-game virtual currency", PEGI 16 is the default for them since June 2026, and since October 2026 the ratings body has been moving existing games up to 16. A 16 rating would lose supervised under-16 accounts across Europe, a large share of the likely audience.

## The routes

1. **Energy refill.** 50 gems refill the arcade's energy (`core/src/flow-shop.ts`, `refillEnergy`). Ordinary plays pay arcade tokens, and tokens buy random arcade packs (450 tokens). A single gem-bought play deliberately pays no tokens "because tokens buy random packs" (`flow-arcade.ts`), but the refill goes round that rule. Checked in the code on 14 December.
2. **Sold coins.** Coins are sold in the 1.99 starter offer (5,000 coins), paid on the premium pass track and paid by gem-bought plays, and coins buy an extra random pack once a day at 2,000 (`flow-packs.ts`, `shelf.extraPackCoins`).
3. **Pass ad rewards.** Pass holders get the rewarded-ad bonuses without the ad, and one of them puts a pack on the shelf, up to twice a day (`config-ads.ts`, `flow-ads.ts`).
4. **Pass perks.** The pass grows the pack shelf from 3 to 5, adds an energy point and lengthens the token tray from 8 to 12 hours (`config.ts`). The lowest risk of the four.

Routes 2 to 4 are from the report's reading of the code; only route 1 was checked again by hand.

## What is needed

1. Get a written answer from the PEGI helpdesk or the Games Rating Authority on whether an indirect route counts, before filling in the age-rating questionnaire.
2. The report's recommendation is to close the doors rather than argue: refilled plays pay coins and pass XP like gem plays (no tokens); take coins out of the starter offer and premium track, or stop coins buying packs; give pass holders a fixed reward in place of the ad pack bonus; treat the larger shelf and tray as lower risk.
3. Publish the odds for every pack type anyway (the server already rolls packs from config).
4. Record the decision in `docs/native-release.md` and the store listing notes.

Rules go in `core` with their numbers in the config; the pacing simulation needs re-running after the change.

## Done when

There is no path from real money to a random pack, or a written decision to accept one, and the age-rating answers match.

## What was built (15 December 2026)

Decided with Jake: bought packs show their players before the buy, and Pass holders watch the ad for the pack bonus.

- **A fifth route, missed by the report:** the Pro pack (8,000 coins) was random too.
- **Bought packs are offers** (`core/src/pack-offers.ts`, `packOffer`): the extra pack, the Pro pack and each Position pack show three named players drawn from the club, the day, how many of that kind were bought today and the position. No server secret (they are shown anyway), and the catalogue is sorted by id first so the phone and the api draw the same three. They do not count towards or move the Star guarantee.
- **The buy names what was shown** (`shown`, the player ids in order). The server sells only if that is still the offer, and refuses an old one with `offer-changed` (a new day, a buy since, a promotion). Api: `/game/packs/buy`, `/game/packs/pro`, `/game/packs/arcade` take `shown`.
- **The shop** (`components/packs/BoughtPacks.tsx`) lists the three players under each bought pack, in rows of a fixed height. The "See the odds" links under them are gone; the odds sheet still covers the random packs.
- **Pass and the pack ad** (`passSkipsAd` in `core/src/flow-ads.ts`): the api, the ad button and the ad hook all ask it. A Pass holder skips the ad for every reward but the pack.
- Unchanged, so free players' routes are not touched: coins in the starter offer and premium track, gem plays paying coins, the energy refill, the Pass's bigger shelf and longer tray. With nothing bought being random, those no longer reach a random item, except the Pass's larger shelf of free packs, which is left for the rating body's answer.
- Tests: core (offers, a stale offer, catalogue order, the ad rule), api integration (`packs.spec.ts`, `ads.spec.ts`), e2e (`app.spec.ts`, `shop.spec.ts`).

Left for Jake: the written answer from PEGI or the Games Rating Authority before the questionnaires (see "An honest age rating" in `docs/native-release.md`). The [follow-up simulation](../reference/pacing/pacing-report-v13.md) covers bought packs without the guarantee. See the [review](../research/2026-12-15-main-review/report.md) for the comparison.
