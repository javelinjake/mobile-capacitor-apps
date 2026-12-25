# Step 6: the house, sets and side quests

Status: building
Size: large
Priority: 7
Summary: Eight more jobs for your own house, 19 side quests with choices you can see, a notice board, a present for everybody, and a reward for finishing each set.

From the owner, 25 December 2026: "there could be side quests and rewards for completing all the 3D printing things you need in your house", and "because you fixed all those aspects" for the same in each place.

## Your house

The four jobs there now stay exactly as they are. Eight more turn up over the year. Nobody asks: you hear a drip, or a curtain falls down, and it goes in the notebook when you look at it.

| Job | Room | From day | Plastic, and why | Uses |
| --- | --- | --- | --- | --- |
| Kettle lid knob | Kitchen | 3 | PETG, hot and wet | First layer |
| Curtain rail end | Bedroom | 5 | PLA, dry and light | |
| Door stop | Kitchen | 12 | TPU, soaks up the bang | The fit: stays |
| Window box brackets | Garden | 17 | ASA, out in all weathers | Which way up: pull length, props width |
| Bath plug | Bathroom | 24 | TPU, squashes in to seal | The fit: slides |
| Cat flap hinge | Kitchen | 31 | Nylon, swings all day | Which way up: pull length, props height |
| Clothes airer | Kitchen | 36 | Nylon, gears | Things that move |
| Landing lamp | Bedroom | 45 | PLA, indoors | No hole to measure: the other half |

What you get:

| Done | Reward |
| --- | --- |
| 4, the ones there now | **A shelf of your own** in the bedroom. Put up to six things you have printed on it |
| 8 | **The airing cupboard keeps filament dry.** A spool does 11 prints and not 9. (Damp filament is a real problem) |
| 12 | **The housewarming.** Everybody comes round. Three new designs, and the house has its lights on in every window from then on |

The cat flap brings the cat in. It sleeps on the end of the bed.

## Side quests

19 of them, one or two things to do each, mostly with two good answers. **The village shows which you chose for ever, and nobody ever says the other would have been better.** The first two are in May, which is free. None is needed for the story, and one that follows from the story waits for it: the postcards for meeting Ida, the last ticket for the light. You can say "Not now" and they ask again another day. "From" is the first day it can come up.

| Side quest | Who | From | What goes on | You make | The choice |
| --- | --- | --- | --- | --- | --- |
| The wobbly table | Sunita | 3 | One table leg has always been short | A foot. TPU | Level the table, or give all four a foot and make it the tallest in the room |
| The missing knight | Dev | 5 | His chess set has a knight missing and nobody knows what it looked like | A knight. PLA. First layer | Copy the other one, or make it a cat |
| The swap shelf | Pat | 11 | Books people have finished with, in a wet box | Brackets. ASA | By the post office, or by the allotment gate |
| The gull | Kit | 16 | A gull is stealing chips, and it has a system | A bird. ASA | An owl to frighten it, or another gull for company |
| The bottle | Mags | 19 | A bottle on the sand with a letter in it, and the stopper gone | A stopper. TPU. The fit: stays | Send it on its way, or keep it on the boat |
| HELLO | Arthur | 23 | He has painted HELLO in stones for years. He would like letters | Letters. ASA. No hole to measure: the photograph | HELLO, or STAY A BIT |
| The quiet bell | Dov | 25 | His shop bell goes off when the wind blows | A clapper. TPU | Hush it, or tune it |
| The owl box | Joyce | 30 | Something is living in the hive shed | A front for a box. ASA. Which way up: pull width, props length | Facing the moor, or facing the bees |
| The lost tune | Olwen | 32 | The organ has a tune nobody has a card for | A card. PETG. No hole to measure: the smudged drawing | The slow one, or the silly one |
| Fair's fair | Fitz | 30 | He wants callipers for the marrow show, for reasons | Callipers. PLA. The fit: slides | Fair ones, or a pair that adds an inch to everybody's |
| The dark stop | Dev | 36 | The last bus stop has no light | A shade. ASA | Over the bench, or along the path |
| The second tune | Mrs Lall | 38 | The music box has another drum, and it will not turn | Gears. Nylon. Things that move | Play it for the street, or teach it to Wren |
| The ghost's friend | Mr Cole | 40 | His ghost is lonely. He denies saying so | A second ghost. PLA in Glow. First layer | A frightening one, or a frightened one |
| Twenty two years of postcards | Ida | 52 | One a week to Bex, never sent, in a drawer | A rack. PLA. Filling the plate | In order for Bex to read, or all over the wall |
| The icy steps | Noor | 59 | The harbour steps are lethal and there is a form about it | Grips. TPU. Filling the plate | Waves, or fish |
| The sledge | Marta | 57 | One runner gone, and it has just snowed | A runner. Nylon. Which way up: pull length, props width | Fast, or one that steers |
| Five minutes | Tomasz | 71 | A new strap for the watch he never looks at | A buckle. Nylon. The fit: turns | Set it right, or five minutes fast |
| The guest book | Ines | 65 | Her visitor's book has come apart | Rings. PETG. The fit: turns | Her page says VISITOR, or it does not |
| The last ticket | Len | 78 | A punch for one last ticket | A punch. Nylon. First layer | The hole is a tram, or a lighthouse |

A side quest is a list of steps in `quests.json`, and the words are in `story/quests/`. Six kinds of step, and no others: **hear** (a person says something), **look** (at a thing), **find** (something out in the world), **make**, **choose**, **give**. One runner in `core/src/play/quests.ts` does them all, so the next one is words and a drawing and no code.

```ts
interface Quest { id: string, who: Who, from: number, when?: When, steps: Step[], answers?: [Answer, Answer], gives: Reward }
```

Each pays, and gives one of: a finish, a design, a spool, or a stamp on Pat's card. At most two are waiting at once, and no two people start one on the same day.

## The notice board

Outside the post office from day 3. **One new card a day, two on a Thursday, three pinned at most**, and a card left for a week comes down without a word.

Cards are made from things you can already print, by the dice: who, how many, and what for. "Six plant pots, blue if there is any, for a surprise. Do not tell Pat. Pat." Forty endings, twenty people. A third ask for a finish or a design. They pay, and every fifth card gives a finish.

## Presents

Everybody would love one thing. **You work out what from what they say and where they live**, print it, and give it. One present each, for good. A wrong guess is liked and handed back: "Lovely. But I think it's more your sort of thing."

| Who | What | Who | What |
| --- | --- | --- | --- |
| Bex | Lighthouse night light, Glow | Len | Tiny tram, Wood |
| Pat | Glasses stand, Silk | Wren | Walking mouse, any |
| Marta | Biscuit tin lock, any | Dev | Little lamp, Glow |
| Mrs Lall | Dancing bird, Silk | Sunita | Tea spoon, Silk |
| Noor | Paper clip the size of a shoe, any | Mags | Toy boat, Beach |
| Dov | Counting frog, any | Kit | Fold-up boat, Beach |
| Fitz | Second place cup, Silk | Joyce | Bee, Silk |
| Arthur | Toast rack, Wood | Tomasz | Egg timer, any |
| Ines | Front door key ring, Wood | Olwen | Rocking horse, Wood |
| Mr Cole | Rubber chicken, any | Ida | Postcard holder, Wood |

Told apart by a hint the notebook keeps once you have heard it. After 5 presents, a spool of each finish. After 10, the stall gets bunting and one more customer. After 15, a "thank you" shelf in the post office with something from each of them. After 20, a photograph of everybody for your wall.

## Designs

18 extra things to print, for the stall, the board, presents and your shelf. The 20 presents use them. Twelve come from taking things apart (step 7), three from the housewarming, three from the villages (step 8).

| From | Designs |
| --- | --- |
| Taking things apart | Toast rack, little lamp, dancing bird, walking mouse, egg timer, tea spoon, tiny tram, biscuit tin lock, toy boat, glasses stand, rubber chicken, bee |
| The housewarming | Lighthouse night light, front door key ring, postcard holder |
| The villages | Counting frog, rocking horse, fold-up boat |

The giant paper clip and the second place cup are cards on the notice board, once Noor and Fitz have been heard.

## Finishing a place

Every place has a page in the notebook: its repairs, its side quests, and what you get. The reward comes when both are done, with a scene, and it changes how you play.

| Place | Reward |
| --- | --- |
| High street | **Pat's window.** Three things of your choosing sell there every day, at full price |
| Harbour | **Mags takes you to the sandbank.** A second beach with better things on it (step 7) |
| Allotments | **Fitz grows maize.** A spool of PLA every Monday. (It really is made from maize) |
| Pier | **Olwen paints you a sign.** The stall sells 20 things and not 14 |
| Station | **A seat by the window.** The railcar to the villages takes 20 minutes and not an hour (step 8) |
| The works | **The big plate.** Small printers take 6 by 6, so nearly every box fits on one |
| The hill (observatory and lighthouse) | **The night boats answer.** One comes in each Friday with a finish for you |

The pegboard keeps its 60 hooks and gains a row for each set.

## Where

- `core/src/rules/sets.ts` (what is in a set, what is done, the reward once only), `core/src/play/quests.ts`, `core/src/rules/notice-board.ts`, `core/src/rules/presents.ts`.
- `core/src/story/quests/<id>.ts`, one file each. `core/src/story/presents.ts`.
- `app/src/pages/PlacePanel.tsx`, `BoardPanel.tsx`, `ShelfPanel.tsx`. A side quest needs no page of its own.
- Art: 8 things in the house, two looks for each of 19 quests, 20 small designs, the shelf.

About 600 lines of writing, in the same voice and 110 characters at most. `check` reads them all.

## Tests

- The four house jobs there now ask, pay and open exactly what they did.
- Each reward is given once, on the day the last thing in its set is done, and works for a save where they were done before this step.
- Eleven prints a spool only after eight house jobs, and a spool already started counts.
- Every side quest can be finished with either answer, and with "Not now" said first.
- Never more than two waiting, and never two started on one day.
- What the village shows follows the answer, after closing and opening the app.
- The board never holds more than three, and never asks for something you cannot print yet.
- The right present counts once. A wrong one comes back to you.
- Skipping every side quest still reaches the ending, in the same number of days.

## Done when

In a playtest, somebody does a side quest while there is a paid repair waiting.
