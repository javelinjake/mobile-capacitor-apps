# Confirm before every gem spend

Status: built
Size: small
Summary: Only buying a bench place asks first; the arcade refill and plays, warm-up retry and club look spend gems straight away.

## Why

Gems are the currency players pay real money for. Jake wants a confirmation before every gem spend, and `AGENTS.md` already says destructive actions confirm with `ConfirmDialog`. The research found regretted spends are punished in reviews (a Top Eleven player lost 60 rests to a mis-tap) and EU guidance on in-game currencies points the same way ([report](../research/2026-12-12-gameplay-and-growth/report.md), improvement 6, which also suggests showing the pound equivalent beside gem prices).

## What is there today

Checked in the code on 14 December: `BenchBuyButton` (`app/src/features/game/components/squad/`) opens a `ConfirmDialog`; `ArcadeScreen`, `ArcadePlay`, `WarmupCard` and `ShopClubLook` spend gems with no confirmation. `KickoffSheet`, `ShopBuy`, `ShopScreen` and `PassScreen` also mention gems and were not checked.

## What is needed

One shared gem-spend confirm (what it buys, the price, gems left afterwards, Cancel and Spend), built from `BenchBuyButton`'s and used by every spend. Move it to a shared package if another app sells gems. Update the e2e tests that click straight through.

## Done when

Every gem spend asks first, with the price and the balance after it.

## What was built (15 December 2026)

- `app/src/features/game/lib/use-gem-confirm.tsx`: `useGemConfirm(balance)` gives `ask({ gems, what, note?, run })` and a `dialog` to render. The question reads "Spend N gems on …?", the body the gems left after (and a note where useful), the button "Spend N gems", and Cancel is focused first. A spend of no gems (a kit or crest change with the Licence) goes straight through.
- Every gem spend uses it: the energy refill (arcade and shop), an extra arcade play, the warm-up retry, kicking off now (only when it costs gems), keeping a broken streak, buying a kit, wearing a kit and changing the crest, and bench places (`BenchBuyButton` moved onto it).
- Kept app-local: no other app sells gems. Lift it into `@ld/ui` when one does.
- Not done: the pound equivalent beside gem prices (the research's other half of this point).
- Tests: e2e `streak.spec.ts` (Cancel spends nothing, then confirm), `shop.spec.ts` (kit and bench).

## After the 15 December review

The [review](../research/2026-12-15-main-review/report.md) listed eight player-started gem spends. All eight ask first: energy in the Shop and the Arcade,
an extra arcade play, bench places, the warm-up retry, a premium kit, a crest or kit change (`identityChange`), kicking
off early and the streak repair. The dialog gives the balance afterwards.

- **Kick off now names what it was shown** (built). The request sends `fixtureNo` and `gems` from the response that
  showed them (`KickoffQuote`, `core/src/flow-kickoff.ts`). The rule refuses a match the timer or another device has
  already played (`kickoff-changed`) and a higher price (`kickoff-price-changed`); the api refuses a request without
  them. Tests: core `flow-kickoff.spec.ts`, api `kickoff.spec.ts`.
- **A merge from a sell list** (built, the review's first finding): the merged player leaves the sale at the tap, the
  Sell button waits for the merge, and the pack's Make room asks with `ConfirmDialog`. Test: `merge-first.spec.tsx`.
