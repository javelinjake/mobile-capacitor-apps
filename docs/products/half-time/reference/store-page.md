# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about privacy.

Paste these in when the first release is made. The words come from the [specification](SPEC.md), apart from the long
description, which was written with the game.

| Field | Text |
| --- | --- |
| Name | Half-Time |
| Subtitle (App Store, 30 at most) | Keep the country’s lights on |
| Short description (Google Play, 80 at most) | Hold the grid at 50 while 1.4 million people put the kettle on. |
| Search words (App Store, 100 at most) | grid,electricity,power,strategy,minimal,management,energy,kettle |

**Description**

> It’s the cup final. In 38 seconds, 1.4 million people will put the kettle on.
>
> You’re running the electricity. Not building the network: riding it, second by second. Hold the grid at 50 while the
> nation watches telly, then survive the ad break.
>
> Gas is slow, so start it before you need it. Hydro is instant and runs out. Imports are late and cost a fortune. The
> wind does what it likes. Get it wrong and a town goes dark. Get it right and nobody notices, which is the job.
>
> • Twelve days of about two minutes, from an ordinary Tuesday to New Year’s Eve
> • A new grid every day, the same one for everybody, with a picture to send
> • A hum you can play by ear, slower days, colours that work without red and green, and nothing you have to hold
>
> The first three days are free, and so is today’s grid, every day. One payment opens the rest. No adverts, no account.

## Pictures

In this order: the surge, the briefing, a blackout, the twelve days, “Nobody noticed”.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None |
| Adverts, tracking across apps | None |
| Counts (PostHog) | Seven, anonymous, off until the player allows them in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One, with an anonymous id. Both stores’ forms need to say so |

The nearest rival is Mini Grid on Steam, which is about building the network. Nobody has checked the name for trademarks.
