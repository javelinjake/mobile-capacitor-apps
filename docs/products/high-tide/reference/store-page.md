# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the short and
long descriptions, which were written with the game.

| Field | Text |
| --- | --- |
| Name | High Tide |
| Subtitle (App Store, 30 at most) | Ten scoops. One castle. |
| Short description (Google Play, 80 at most) | You’ve got ten scoops of sand, and the sea’s coming in. |
| Search words (App Store, 100 at most) | sand,tide,puzzle,water,physics,castle,beach,dig |

**Description**

> You’ve got ten scoops of sand, and the sea’s coming in.
>
> Pile up walls. Dig channels. Take as long as you like. Then press one button, and find out whether the castle’s still
> there.
>
> The water is real water, or near enough: it runs downhill, pools behind walls, creeps round the ends and wears the
> sand away. A wall that holds wave three might not hold wave five. When it goes, your digging is still there, so you can
> move one scoop and go again.
>
> • Forty beaches, from a paddle to a storm
> • A new beach every day, the same one for everybody, with a table for your mates
> • A six second clip of whatever just happened to your castle
> • Nothing’s timed until you say so. Play by dragging, tapping or on a keyboard
>
> Free, with a short advert now and then. One payment takes the adverts away for good and opens forty more beaches.

## Pictures

In this order: the wave about to hit, a plan with channels, washed away, the beach list, today’s table.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None |
| Name | A first name, only if the player sends a daily result to somebody. It goes in the message they send and nowhere else |
| Adverts (Google AdMob) | Yes, unless they have paid. AdMob may collect an advertising id, but only if the player agrees when asked |
| Counts (PostHog) | Seven, anonymous, off until the player allows them in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One, with an anonymous id. Both stores’ forms need to say so |

Protect the Sandcastle and Sandcastle Siege already pit walls against the sea. The scoop limit is what is different here,
which is why it is the subtitle. “High Tide” is a common phrase and nobody has checked it for trademarks. “Ten Scoops” is
the spare name.
