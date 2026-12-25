# The store page

Summary: The words for the App Store and Google Play, the pictures to take, and what each store asks about age and privacy.

Paste these in when the first release is made. The subtitle, the first line, the search words and the pictures come from
the [specification](SPEC.md). The short description and the long one were written with the game.

| Field | Text |
| --- | --- |
| Name | Mother Dough |
| Subtitle (App Store, 30 at most) | Grow it. Name it. Give it away. |
| Short description (Google Play, 80 at most) | Feed a sourdough starter, name him, and give half of him to a friend. |
| Search words (App Store, 100 at most) | sourdough,pet,cosy,bake,virtual pet,friends |

The subtitle is 31 characters, one over Apple's limit. "Grow it, name it, give it away" is 30.

**Description**

> Gerald is fifth generation. He started with someone called Moira, in Leeds.
>
> Take home a piece of somebody else's sourdough starter, give him a name, and feed him. He takes most of a day to
> double. When he does, bake with half of him, or send it to a friend. They name theirs, and it joins the family tree
> under yours.
>
> • A visit takes under a minute, once or twice a day
> • Five things to bake, and a family that goes back to whoever began it
> • No friend with a starter? Adopt one off the orphans' shelf
> • He can't die. Forget him and he sulks, and two feeds bring him round
> • Going away? Put him in the fridge, for up to eight weeks
>
> Free, with no adverts. One payment buys eleven more jars and cloths. Bringing him round never costs anything.

## Pictures

In this order: Home, doubled, the family, give half away.

## Age

There is nothing to rate but the names, which strangers can see. Say yes to user-generated content: names are checked,
can be reported, and are hidden after three reports. There is no chat.

## Privacy

| Question | Answer |
| --- | --- |
| Account | None to see or do. Taking a starter home makes a guest, with no email or password |
| Kept on the server | The starter's name, birthday, parent, last feed, bakes and jar. The town, only if it is turned on, picked from a list. The sign-in, with its internet address and kind of phone or browser |
| Location | Never asked for |
| Deleting it | Settings, "What we keep", "Delete my starter", inside the app. Google Play also asks for a web page that says how |
| Adverts, tracking across apps | None |
| Counts (PostHog) | Five, anonymous, off until allowed in Settings. Only in a build that has a key |
| Crash reports (Sentry) | Off until allowed, and only in a build that has a key |
| Purchases (RevenueCat) | One, an entitlement called `jars`, with an anonymous id. Both stores' forms need to say so |

Nobody has checked the name for trademarks.
