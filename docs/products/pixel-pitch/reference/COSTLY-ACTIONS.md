# Costly actions and lost answers

How Pixel Pitch makes sure one intent causes one charge, grant or attempt when an answer is lost on the way back. Audited on 2026-12-16 for P2.5 of the game reliability change (2026-12-16-game-reliability).

## Two layers

1. **Same key (the client).** Every game and crew write goes through `sendOnce` (`app/src/features/game/api/send-once.ts`, built on `createOperations` in `@ld/api-client`). An intent (account, path, body) keeps its `Idempotency-Key` until the server answers, through a restart, for up to a day. A tap again after a lost answer is replayed by the server (`defineAction`), not applied again. Reads get a new key every time. The Gauntlet kick-off and finish keep their own keys per match (`lib/gauntlet-kickoff.ts`, `lib/gauntlet-finish.ts`), the precedent for this.
2. **The state (the server).** If the key is lost too (another device, storage cleared), the request meets the state the first one made. The rules below decide what happens. Where a second request could charge again, the app now names what the manager saw (`checkSeen` in core, code `seen-changed`). A request that names nothing (an older app) is checked as before.

Every handler runs in `mutateClub`, which locks the club, so two requests run one after the other and the second sees the first's save.

## The audit

| Path | Costs or grants | What stops a second request with a new key |
| --- | --- | --- |
| `/game/train` | coins or tokens, +1 trained | **Added:** `trained` as seen. Before, a second request trained again at a higher price |
| `/game/upgrade` | copies, +1 star | **Added:** `stars` as seen. Before, a card with copies for two merges merged twice |
| `/game/grounds/training/start` | coins, a session | Card already in training (`in-training`) |
| `/game/grounds/training/collect` | +1 trained per session | Collected sessions are removed (`nothing-ready`) |
| `/game/grounds/academy/pick` | a free player | `academy.nextAt` moves on (`academy-not-ready`) |
| `/game/packs/open` | a shelf or Star pack | A pack waiting (`pending-pack`) |
| `/game/packs/buy`, `/arcade`, `/pro` | coins or tokens, a shown pack | A pack waiting, daily caps, and the shown offer reseeds after a buy (`offer-changed`) |
| `/game/packs/decide` | signings and sales | Pack bound to its number and players (`pack-changed`, `no-pending`); P1.3 |
| `/game/goals/free-pack` | shelf packs | `daily.freePackClaimed` |
| `/game/friendly` | a match, coins | **Repeatable by design**, five a day. The client key covers a lost answer |
| `/cup/play-tie` | a tie | One a day (`cup-tomorrow`), shoot-out pending (`cup-shootout`) |
| `/cup/all-comers/enter` | a fee | Entered this week (`cup-entered`) |
| `/cup/all-comers/play` | a tie | **Added:** `round` as seen. Before, a second request played the next round |
| `/game/league/kickoff` | gems, a match | The quote's `fixtureNo` (`kickoff-changed`), price and daily cap |
| `/cup/shootout/start` | a ticket | `shootout.started`; a held ticket is handed back |
| `/game/chance/start` | a moment | The chance is removed (`no-chance`) |
| `/game/challenge/start` | the day's attempt | Played today (`played`) |
| `/game/arcade/start` | energy or gems, a ticket | **Accepted by design:** each start is a new play and an unfinished one is used up (`flow-arcade.spec.ts`). The client key covers a lost answer |
| `/game/warmup/start` | a free ticket | Tried for this match (`warmup-used`) |
| `/game/shop/warmup` | gems, a retry ticket | **Added:** a retry bought and not yet kicked is handed back. Before, every request charged again |
| `/game/transfer/buy` | coins, a player | Bought today (`bought`), daily and weekly caps |
| `/game/transfer/request` | coins, a player | One a day. **Added:** the same player signed today is refused (`bought`), for a day allowing more |
| `/game/signing` | a Star Signing | Offer reseeds (`no-signing`, `not-offered`) |
| `/game/sell`, `/sell-many` | cards for coins | The card is gone (`not-owned`) |
| `/game/shop/energy` | gems, full energy | Full already (`energy-full`) |
| `/game/shop/bench` | gems, bench slots | **Repeatable by design**, three in all. The client key covers a lost answer |
| `/game/shop/kit`, `/game/look/buy` | gems or coins | Owned (`owned`) |
| `/game/stadium/upgrade` | coins, a stand level | **Added:** `level` as seen. Before, an instant level (1 to 3) left the slot free and a retry built the next |
| `/game/grounds/build` | coins, a building level | **Added:** `level` as seen. Before, an instant level 1 let a retry build level 2 |
| `/game/projects/start` | coins, a project | Build slot busy, honour used, quoted cost (`price-changed`) |
| `/game/calendar/save` | gems | Streak no longer broken (`not-broken`) |
| `/game/identity` | gems | Unchanged identity (`unchanged`) |
| `/game/ad/reward` | an ad reward | Daily caps and availability. The pack is paid only by the ad network's verified callback in production; this route pays it only with `ADS_TRUST_CLIENT` (local testing) |

## Tests

- `packages/api-client/tests/unit/operations.spec.ts`: lost answers, restarts, two devices, user changes, a deliberate second purchase, expiry inside the server's retention.
- `app/tests/unit/send-once.spec.ts`: the live game api keeps a key for an unanswered tap, and reads never replay.
- `core/tests/seen.spec.ts` and `api/tests/integration/lost-answers.spec.ts`: training, merging, stands, buildings and warm-up retries sent again with a new key.
