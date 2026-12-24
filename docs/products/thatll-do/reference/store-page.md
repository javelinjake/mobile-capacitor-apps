# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about children, adverts and privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the long
description, which was written with the game.

| Field | Text |
| --- | --- |
| Name | That’ll Do |
| Subtitle (App Store, 30 at most) | A sheepdog and 300 sheep |
| Short description (Google Play, 80 at most) | Start with ten sheep. Try not to lose any. |
| Search words (App Store, 100 at most) | sheep,dog,herding,farm,sheepdog,flock,collie,relaxing |

**Description**

> Start with ten sheep. Try not to lose any.
>
> You’re the dog. Drag anywhere to run, get behind them, and put them through the gate before dusk. Go steady and they
> move as one. Charge in and they’ll scatter.
>
> Every sheep you bring home comes with you to the next field. Bring them all home quickly and there’ll be lambs. Leave
> one behind and it’s left out overnight, unless you ask the neighbour to go and look.
>
> • Thirty fields, from ten sheep in the Home Field to 300 in the Big Gather
> • Lambs that hurry, rams that won’t, bridges, walls, and a road with a car now and then
> • A new trial every Monday: sixty borrowed sheep, three goes, and a table for you and your mates
> • Six dogs with different coats, who all run the same
> • A way to play with no clock, by touch, with a keyboard or with a controller
>
> No account. Adverts only when you ask for one, and one payment takes them away.

Herding needs sight. The counts can be read out, but do not suggest on the page that the game can be played without
seeing it.

## Pictures

In this order, with a big flock first, because the size of it is what no other sheepdog game has:

1. A huge flock pouring through a gate (field 30, half of them in)
2. Keep your distance
3. Three left out
4. The kennel
5. The trial’s table

## Who it is for

Children will play it. If a store lists it as **made for** children, the rules on adverts and tracking get much stricter.
List it for everyone and keep the art plain. Adverts are asked for rated General and not personalised
(`@ld/native/ads`); set the same limit in AdMob’s own settings.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None. Somebody who starts or joins a trial’s table gets an anonymous guest on the server |
| Name | A first name, only for the table, seen by whoever has its code. Settings deletes it, the guest and their times |
| Adverts (AdMob) | One kind, only when asked for. Google’s consent form comes first where the law needs it. The stores’ forms must say that the advert company may collect data |
| Counts (PostHog) | Seven, anonymous, off until the player allows them in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | Four, with an anonymous id. Both stores’ forms need to say so |

## The name

It is what a shepherd says to call a dog off, and it is well known from a film about a pig. The phrase is ordinary. Do not
use the word that follows it in the film, the film’s name, or anything that looks like it. **Nobody has checked
trademarks.** Sheepdog World is on both stores.
