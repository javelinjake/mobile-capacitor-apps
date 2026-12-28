# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the long
description, which was written with the game.

| Field | Text |
| --- | --- |
| Name | One Lap |
| Subtitle (App Store, 30 at most) | A new track every day |
| Short description (Google Play, 80 at most) | Same track. Same car. Your mates. Midnight. |
| Search words (App Store, 100 at most) | racing,daily,time trial,ghost,lap,friends,arcade,top down |

**Description**

> Same track. Same car. Your mates. Midnight.
>
> There’s one new track a day, and everybody gets the same one. Drive it as often as you like. Only your best lap counts.
>
> Hold the left side to turn left and the right side to turn right. That’s all there is to it: no brake, no upgrades, and
> no crashing out. Run wide and the sand slows you to a crawl. Your mates’ ghosts are on the track with you, so you can
> see exactly where they’re quicker.
>
> • A new track at midnight, UK time, and yesterday’s is closed
> • A group for your mates, by link. The quickest lap wins the day, and the most points wins the week and a gold wing
> • Your own ghost to chase, and up to three mates’
> • Three stars to win on every track, with a pace car to beat when nobody else is about
> • 50 more tracks that never close, in five cups. Win stars to open the next, and see which mates got there first
> • Slide with one thumb, a map that stays still, a slower car with its own table, and kerbs in black and yellow
>
> Today’s track and all 50 levels are free, for good. A season is one payment, with no renewal, for the days you missed: all 90
> tracks to drive whenever you like, corner-by-corner times against any mate, and four more car colours. Nothing for sale
> makes the car faster. No adverts.

It cannot be played without sight, so do not suggest that it can.

## Pictures

In this order: chasing Leah’s ghost, a new best, the week’s table, a wall of maps, the big yellow car.

## Privacy

| Question | Answer |
| --- | --- |
| Account | One is made on the phone, with no email. It can be deleted in Settings, and the laps go with it |
| What is kept | A first name, a car colour and laps. Groups see all three |
| Adverts, tracking across apps | None |
| Counts (PostHog) | Six, anonymous, off until the player allows them. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One for each season, with the account’s id. Both stores’ forms need to say so |

The nearest rival is Hot Lap League, with ghosts and far more tracks. Lead with the one thing it does not do: everyone on
one track, for one day. Nobody has checked the name for trademarks.
