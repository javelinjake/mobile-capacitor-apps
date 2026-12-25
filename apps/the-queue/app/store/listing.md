# The Queue: what goes on the store pages

The words are from `docs/the-queue/spec.md` unless they're marked **new**. The pictures are in `app-store/` (1320 x 2868, a 6.9-inch iPhone) and `google-play/` (1080 x 1920), drawn by the game itself: `pnpm --filter @ld/app-the-queue pictures` takes them again. The big Google Play picture is `../../brand/play-feature-1024x500.png`.

| Field | Text |
| --- | --- |
| Name | The Queue |
| Subtitle | An incremental game about waiting |
| First line | Three people are outside a door. Join the back. |
| Search words | incremental, idle, funny, british, story, ending |
| Kind | Games, Simulation (**new**) |

The subtitle is 33 characters and Apple allows 30, so it can't go in as it is. Google's short description allows 80, so it's fine there. One that fits Apple: "An incremental about waiting" (**new**, 28).

## The long description

All **new** after the first line, and made of things the spec says.

> Three people are outside a door. Join the back.
>
> Say it won't be long. More people join. Sell them tea, put up a rope and start a rumour about what it's all for. The queue goes round the corner, out of the high street, along the bypass and as far as the coast. Then further.
>
> It takes about five hours, and it ends.
>
> - Free as far as the coast, about 45 minutes in. One payment opens the rest.
> - No ads, no accounts, no subscription.
> - Works with no signal.
> - The queue keeps growing while you're away.

## Pictures, in order

1. The start
2. The bypass
3. A rumour
4. Where it goes

Never the ending.

## What the stores ask about privacy

- **Nothing is collected until the player switches on anonymous counts.** Then it's five: a place reached, a rumour spread or left, the price seen, the rest bought, the end reached.
- In both forms: product interaction and purchase history, not linked to the person, not used for tracking. PostHog handles the first and RevenueCat the second.
- What's typed to the clerk is kept on the phone and never sent. It's on the ticket picture, which goes wherever the player shares it.
