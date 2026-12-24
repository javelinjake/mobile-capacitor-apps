# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about age and privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the short
description and the long one, which were written with the game.

| Field | Text |
| --- | --- |
| Name | Treble Top |
| Subtitle (App Store, 30 at most) | Flick darts, break the rules |
| Short description (Google Play, 80 at most) | Nine darts. One landlord who’s moved the board. |
| Search words (App Store, 100 at most) | darts,roguelite,roguelike,pub,flick,arcade,treble,dartboard |

**Description**

> Nine darts. One landlord who’s moved the board.
>
> Put a finger down, line up the sight, and flick. How fast sets the height, and how straight sets the side. The game
> tells you “A bit soft”, “Good weight” or “A bit hard” after every dart, so a miss is always yours.
>
> Beat the target and you pick a beer mat. Each one breaks a rule for the rest of the run: trebles three times as wide,
> sevens that count as 27s, a dart that comes back when it misses. By the third pub you might be holding eight.
>
> Then there’s the landlord. Spinning Norm turns the board after every dart. Dim Dot puts the lights out while you
> throw. Treble Trev says singles score nothing.
>
> • Three pubs, six landlords and 40 beer mats, in about ten minutes
> • Tonight’s run: the same landlords and the same mats for everybody, one go, and a table for your mates
> • Tap to throw, a flick strength that suits your thumb, left-handed play, and a score that reads itself out
>
> The first two pubs are free for as long as you like. One payment opens the rest. No adverts, no coins, no paid darts.

## Pictures

In this order: a fat treble with two darts in it, picking a mat, Spinning Norm, the cabinet, tonight’s table.

## Age

Nobody is shown drinking, and no pint is drawn anywhere, icon included. The pubs are backdrops and the upgrades are
called beer mats, so answer “infrequent” to the question about alcohol references. The spec says Apple rates that 13+.
Check its [rating guide](https://developer.apple.com/help/app-store-connect/reference/age-ratings) when filling it in.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None to play. Starting or joining a mates’ table makes a guest account, with no email or password |
| Name | The first name typed when joining a table. The people on that table see it |
| Game data on the server | Each night played for a table: matches won and darts used. Where the darts landed is sent to be checked, and not kept |
| Deleting it | Settings, “Delete my name and scores”, inside the app. Google Play also asks for a web page that says how |
| Adverts, tracking across apps | None |
| Counts (PostHog) | Seven, anonymous, off until the player allows them in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One, with an anonymous id. Both stores’ forms need to say so |

“Treble top” is ordinary darts language. Nobody has checked it for trademarks.
