# M7 · Targeted recruitment and specific player purchases

Status: built
Size: large
Summary: Targeted recruitment and specific player purchases.

[Master plan](../changes/2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## 9. Phase 7 — Targeted recruitment and specific player purchases

Extend the existing transfer market with **Player Requests**.

The existing daily transfer list remains available. Player Requests provide a more expensive route for managers who have a particular objective.

### 9.1 Recruitment options

| Request | Player objective |
|---|---|
| Find a duplicate | Select an owned footballer and buy a spare copy |
| Find a skill | Find players whose existing skill matches a selected skill |
| Find a position | Fill a specific positional weakness |
| Build a Nations squad | Find eligible players from the required nation |
| Build a Clubs squad | Find players who satisfy the current club restriction |
| Complete a collection | Find an eligible missing catalogue player |

Display all matching eligible players with their name, appearance, rarity, position, rating, fixed skill, unlock requirements and exact coin price.

The manager chooses the player before spending.

### 9.2 Initial purchase rules

- Unlock after reaching Floodlit League 2.
- One targeted purchase per server day.
- Count targeted purchases towards the existing daily transfer allowance.
- Retain the shared weekly limit for Star and Legend purchases.
- Use twice the ordinary named transfer price as the starting premium.
- Respect catalogue eligibility and progression restrictions.
- Allow duplicates on a full bench when they stack onto an existing card.
- Require room before signing a new player.
- Prevent buying a useless duplicate for an already completed card unless it has an explicitly supported purpose.
- Provide no paid refresh or random recruitment outcome.

All limits and prices must live in the game configuration and be tuned through simulation.

### 9.3 Improve the upgrade experience

The existing merge system requires 2, 6, 18 and 54 spare copies for successive upgrades. Make that progression clearer.

Example:

```text
REYES                         99 OVR
★★★★☆

42 / 54 spare copies

Next upgrade
Rating                 Already at maximum
Poacher                Level 2 → Level 3
Expected goals bonus   +5% → +8%

12 more copies required

[Request another copy]
```

Use the existing `nextStarGain`, `copiesToUpgrade`, skill definitions and training limits as the source of truth.

A purchased player retains their existing assigned skill. Recruitment should never let a manager arbitrarily change a footballer's skill or bypass the normal upgrade requirements.

### 9.4 Purchase integrity

The purchase action must identify the requested player, current offer period, quoted price and eligibility context that the manager saw.

Revalidate everything within the existing club transaction. Reject an expired offer, changed price, changed squad eligibility, insufficient balance or exhausted allowance.

Use the existing signing, collection, bench, ledger, rate-limit and idempotency mechanisms.

## Progress

Built on main; needs a phone check. What is left is listed last.

- **Rules (core `requests.ts`).** `requestMatches(request, ctx)` lists every footballer who fits, best first, at `requestPrice` (the list price times `market.requests.priceMultiple`, 2). Only footballers in packs, of a rarity the club's league packs can hold (`oddsForTier`), and never a copy for a card already at the top star (no useless duplicates). Kinds: a copy of an owned footballer, a skill (their fixed skill), a position (main or second), a nation, an album team (the Clubs squad: album teams are the game's clubs) and the missing players of an album team.
- **Limits.** `market.requests`: opens at tier 5 (Floodlit League 2), one a day. A request uses one of the day's transfer-list signings and counts towards the week's Stars and Legends (`transfers.requests` on the club). A copy stacks on its card even with a full bench; a new footballer needs room. No refresh and nothing random.
- **Integrity (9.4).** `POST /api/game/transfer/request` `{ request, playerId, day, price }`: the request, the footballer chosen, the day it was shown and the quoted price. Checked again in the club's transaction (`buyRequest`): `expired`, `price-changed`, `not-offered` (no longer fits), `request-limit`, `weekly-limit`, `coins`, `bench-full`. Ledger reason `request`. Same rate limit and idempotency as the other pack actions.
- **Screen.** Under the transfer list (`/transfers`): what to ask for and which one, then everyone who fits with appearance, name, nation, position, rarity, rating, skill and exact price; a tap opens the footballer with their skill, when it unlocks, and for one already owned the spare copies held and still needed. `?request=duplicate&target=<playerId>` opens it on a footballer; the player sheet's merge section links there ("Request another copy") when requests are open and the merge is not ready. Below the opening league it says where requests open.
- **Upgrades (9.3).** The player sheet already shows spare copies held and needed, the rating and skill level the next star brings, and why a star adds no rating at 99; the request sheet repeats copies held and needed.
- **Switch.** `matchday.switches.recruitment`, now on by default.
- **Left.** Prices and limits are placeholders until the economy simulation (M9).
- **Checked.** Core requests tests (each kind, top-star copies, league rarities, the day, price, limits shared with the list, coins, bench); api requests suite (refusals with their codes, purchase, ledger, second request refused); in the browser: the list for goalkeepers at Floodlit League 2, a purchase, the day's limit, and the deep link from a footballer.
