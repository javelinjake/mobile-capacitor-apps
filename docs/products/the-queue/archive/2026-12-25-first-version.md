# The first version: the whole game

Status: built
Size: large
Summary: All seven stages of the supplied spec, from three people outside a door to the ending, with one purchase, sound, reminders, counts and store pictures.

Built on 25 December 2026 from `docs/the-queue/spec.md`, `shared.md` and the 15 designs.

## What was decided

- **App ID** `uk.co.lewisdigital.thequeue`. Phones only, upright, with no public web version.
- **RevenueCat is contacted only** when the purchase screen opens, Restore is pressed or a payment is waiting on somebody else. Otherwise the game doesn't use the network.
- **Counts go to PostHog** and are off until they're switched on in Privacy. Crash reports are the stores' own.
- **At all the way round** the five lines play in order, then the ending's silence starts.
- **A new place waits on the doorstep** while anything's open over the queue, so nobody misses it.

## What moved into shared packages

- `@ld/native/react`: `usePhoneTextSize`, so text follows the phone's own setting.
- `@ld/native/unlock`: one purchase that stays open offline. Copied unchanged from the Half-Time branch, so the two merge cleanly.
- `@ld/config-vite`: `shopKeys`, which stops a release that has no store keys or a pretend shop.

## Still open

Everything that needs an account, a real phone or the owner's say is in [LEFT-TO-DO](../../../the-queue/LEFT-TO-DO.md).
