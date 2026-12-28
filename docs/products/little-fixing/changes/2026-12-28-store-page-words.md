# The store page: words and eight pictures

Status: proposed
Size: small
Summary: A short description, a long one, and a list of eight screenshots with a caption each, for the owner to change or agree. Nothing here has been put in a store.

**This is a proposal for the owner.** Every word in it is waiting for a yes. It says nothing about price, dates, how long the game is, or what might come later.

## Why

The game has grown since anybody last described it: the months, the bench, boxes, the big days, the railcar, and what comes after the ending. The store page has to say what is in it now.

## What is there today

- **One line about the game**: `description` in `apps/little-fixing/app/app.meta.ts`. "Everything here is missing a small part. You’ve got a 3D printer and nowhere to be."
- **Pictures the repo draws**: the icon for both stores, Google Play's wide banner (`play-feature-1024x500.png`) and the picture that goes with a link (`og-image.png`). `pnpm --filter @ld/app-little-fixing brand:build` makes them all from `apps/little-fixing/brand/build.ts`.
- **No screenshots.** Nothing in the repo makes them, for any app. They are taken by hand from a build.

## Short description

Google Play allows 80 characters. This is 75.

> Everything in the village is missing a small part. You've got a 3D printer.

## Long description

Google Play and the App Store both allow 4,000 characters. This is about 2,000. It is plain text, so it can be pasted into either.

> Everything in the village is missing a small part. The gate has no handle. The letterbox has no flap. The big wheel has a gear gone, and the lighthouse has been dark for a long time.
>
> You've got a 3D printer.
>
> Find what's broken. Hear somebody out. Measure the gap, work out which plastic will do, print it, and walk over and fit it. Then see what it changes, and who it changes it for.
>
> PRINT IT PROPERLY
> Some things have to stand the rain. Some have to bend. Some have to fit just so, or go on the plate the right way up, or turn when the gear beside them turns. You learn one thing at a time, from people who live there. Get it wrong and it squeaks, or it droops, and somebody tells you kindly.
>
> A YEAR IN AN ENGLISH VILLAGE
> A month is a week, from May round to April. The light changes, the weather changes, and every month has a day that everybody turns up for. Level the tables for the Long Table. Judge the marrows. Draw your own lantern and carry it down to the harbour. Choose the order the fireworks go up in.
>
> PLENTY TO BE GETTING ON WITH
> - Sixty things to mend, and more in your own house
> - Boxes to pack on to the printer's plate, in time for the van
> - A beach to comb for plastic to melt down and print with
> - Old things to take apart, to see why they broke
> - A Saturday stall, and a present for everybody once you've worked out what they'd love
> - A railcar to three small villages down the line, each with troubles of its own
> - A story with a proper ending, and plenty to do after it
>
> TAKE YOUR TIME
> There's nothing to fail and nobody to fight. If you'd rather nothing was a matter of timing, turn on Steady hands. If you'd rather things kept still, turn on Steady lights.
>
> HOLD IT HOW YOU LIKE
> Upright, your phone is a handheld that you printed yourself. Turn it sideways and the village fills the screen. Use the buttons, or tap where you want to go. It works with no signal, and there's no account to make.
>
> The first month, your house and the high street are free. One ticket opens the rest. No adverts.

## Eight pictures

In this order, because most people see the first three. Upright, except the second and the seventh. "How to get there" starts from a moment on the Playtest page of a test build, so that anybody can take the same picture again.

| | What is in it | Caption | How to get there |
| --- | --- | --- | --- |
| 1 | You at the garden gate with the handle in, on the handheld | Everything here is missing a small part | A new game, and mend the gate |
| 2 | The high street in June, sideways, with people about | A village to walk round, a printer to put it right | June begins, then downstairs and out along the path |
| 3 | Choosing which way up to print it | Work out how to print it | Which way up: press A, then "To the bench" |
| 4 | A box half laid out on the plate | Pack the plate. The van comes at five | A box to pack: press A, then "Lay it out" |
| 5 | The harbour with everybody's lanterns | Every month has a day of its own | The Lantern Walk: draw one, and walk it down |
| 6 | The high street in snow | From May to April, whatever the weather | January begins, then on to tomorrow until it snows |
| 7 | The cable car on its way up, sideways | Three more villages down the line | The cable car: press up to get in |
| 8 | The toaster in bits on the bench in your room | Take it apart. See why it broke | Something to take apart: press A, and take off all you can |

- **None of them gives away the ending.** The lighthouse is only ever seen dark, or not at all.
- Taken with the words at their usual size, at the sizes in [native release](../../../native-release.md): a 6.9 inch iPhone, a 13 inch iPad, because the game runs on tablets, and an Android phone.
- All but the first, the fourth and the eighth show something behind the ticket. The last line of the long description says what is free.
- Use pictures from the game as it is, with nothing drawn on top but the caption.

## For the owner to decide

- Whether to say "One ticket opens the rest" in the description, or leave it to the store's own line about purchases.
- Whether "for a long time" about the lighthouse says too much.
- The App Store's subtitle and search words, the age rating and the privacy answers. None is written here.

## Done when

The owner has changed or agreed the words, and the eight pictures have been taken from the build that goes to the stores.
