# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the long
description, which was written with the game.

| Field | Text |
| --- | --- |
| Name | Two Point Two |
| Subtitle (App Store, 30 at most) | A pit stop with your fingers |
| Short description (Google Play, 80 at most) | Jack, gun, tyre, gun, jack. You’ve got two seconds. |
| Search words (App Store, 100 at most) | pit stop,racing,reaction,speed,daily,fingers |

**Description**

> Jack, gun, tyre, gun, jack. You’ve got two seconds.
>
> Hold the jack with one finger. Loosen the nut with another. Swipe the old tyre off and the new one on. Tighten the nut,
> wait for the green, and let go.
>
> Let go too early and the wheel leaves without the car. It’ll tell you how early.
>
> • Timed to the thousandth, from the moment your finger moved
> • One stop a day, the same one for everybody, with a table for your mates
> • Practice for as long as you like, with your best at each of the five jobs
> • Big targets, left-handed, or one finger at a time
>
> Free, with a short advert now and then between practice goes. One payment takes the adverts away for good, and adds a
> van, a tractor, a tuk-tuk and a hearse.

Never name a real series, team, tyre maker, circuit or driver anywhere in the listing, and never write “F1”. All of it
needs a licence.

## Pictures

In this order: mid-stop, too early, your time, three fingers.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None |
| Name | A first name, only if the player sends a time to somebody. It goes in the message they send and nowhere else |
| Adverts (Google AdMob) | Yes, unless they have paid. AdMob may collect an advertising id, but only if the player agrees when asked |
| Counts (PostHog) | Five, anonymous, off until the player allows them in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One, with an anonymous id. Both stores’ forms need to say so |

What is different here is several fingers at once: Super Pit Stop is a button basher, and Pit Stop Idle is about growing a
team. Nobody has checked the name for trademarks.
