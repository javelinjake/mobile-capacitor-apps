# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about age and privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the short
description and the long one, which were written with the game.

| Field | Text |
| --- | --- |
| Name | Flea Market |
| Subtitle (App Store, 30 at most) | Merge it, haggle, mend the hall |
| Short description (Google Play, 80 at most) | Turn a teaspoon into a silver service. Then argue about the price. |
| Search words (App Store, 100 at most) | merge,antiques,market,haggle,shop,cosy,no energy,offline |

The subtitle is 31 characters, one over Apple’s limit. “Merge, haggle, mend the hall” is 28 and says the same.

**Description**

> Turn a teaspoon into a silver service. Then argue about the price.
>
> A van turns up full of junk. Put two of the same thing together and you’ve got something better. Two teaspoons make a
> teacup, two teacups make a milk jug, and a few days later you’re holding a silver service.
>
> Then somebody wants it. Pat says she’s seen better in a skip, and pays well in the end. Jas loves everything and hasn’t
> got any money. Lady Blythe has never asked what anything costs, so don’t make her start. Take their first offer, or ask
> for more and see how far they’ll go.
>
> The money mends the market hall, one job at a time, until the doors open.
>
> • 36 things to make, twelve regulars to work out, and twelve jobs on the hall
> • You never wait. There’s no energy, no timers and nothing to buy in the middle of a day
> • Sunday fair: the same van and the same people for everybody, one go, and a table for you and your neighbours
> • Buttons in place of the slider, names under the pictures, and customers who don’t leave, for anybody who wants them
>
> The first four jobs are free. One payment opens the rest of the hall. No adverts.

## Pictures

In this order: Pat’s first offer, a busy stall, sold for £70, the hall before and after, “You never wait”.

It’s a crowded shelf, so the first picture is somebody arguing and not a grid of teacups.

## Age

Nothing here needs a high rating: no violence, no drinking, and no gambling. The haggling is not a bet, because nobody
loses the thing or the money. The people on a Sunday table see each other’s first names, which Apple and Google both ask
about.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None to play. Starting or joining a Sunday table makes a guest account, with no email or password |
| Name | The first name typed when joining a table. The people on that table see it |
| Game data on the server | Each Sunday played for a table: the list of what was tapped, the sales and the takings. People on the table can see how a go was done once they’ve had theirs |
| Deleting it | Settings, “Delete my name and Sundays”, inside the app. Google Play also asks for a web page that says how |
| Adverts, tracking across apps | None |
| Counts (PostHog) | Seven, anonymous, off until the player allows them in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One, with an anonymous id. Both stores’ forms need to say so |

## The name

It isn’t settled. Treasure Flea Market is already on both stores and is also about doing up old things. The spec suggests
“Call It a Tenner” instead. Nobody has checked either for trademarks. The app id, `uk.co.lewisdigital.fleamarket`, can’t
change once it’s in a store, but players never see it.
