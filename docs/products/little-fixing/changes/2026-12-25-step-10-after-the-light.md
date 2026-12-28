# Step 10: after the light

Status: building
Size: large
Priority: 11
Summary: The story ends properly in November, and then the game stays open: a short new story that runs to April, a village to improve with the money you have, a letter from away every Monday, a new puzzle every day, one book that adds it all up, and a way to add chapters for years.

From the owner, 25 December 2026: the story "still needs to be big enough but open ended so that we can continue", with "a solid ending", and "there needs to be enough things to continue doing after the ending", for "people who have completed it all" who are "waiting for the next add-ons".

## The ending stays the ending

The lighthouse is lit, everybody is there, and that story is over. Nothing here changes a word of it. What comes after is a new story and not a longer goodbye.

## Chapters

**Built.** `core/src/rules/chapters.json` is the list, in order, and `core/src/story/chapters/` is the words. A row is the id, the version of the game it came with, and either the two repairs it goes between, or that it is a village, or that it has a letter and rules of its own.

- The story so far is written as chapters too: The Gate, The High Street, The Harbour, The Allotments, The Pier, The Station, The Works, The Hill, The Light, the three villages, and The Other Light.
- **A story page**, behind a button at the end of the Map tab, lists the ones you have started, the one you are on, the next one without its name, and always one line at the end about what is not here yet: "There's more track being laid past Great Wobbling. Arthur says it'll be ready when it's ready."
- **The map has an edge.** Past the last station the line goes on and the paper runs out. Out to sea there is half an island, drawn in pencil.
- **When an update brings a new chapter**, the next morning there is a letter on the mat about it, for everybody who can begin it, whatever they have finished. `save.letters` remembers which have come and which have been read, so none comes twice. A save from before there were chapters opens, and gets the one letter that makes sense for it.
- How to add one is written down in `docs/products/little-fixing/reference/adding-a-chapter.md`: the files, in order, and the one command that says what is missing.

## The mat

**Built.** Letters come through the door and wait on the mat just inside it, in the kitchen: chapters now, and letters from away and invitations to big days later. One page shows any of them, and keeps the old ones. Press A on the mat to read. Never more than two waiting. A new kind of letter is a line in `rules/letters.ts` and a line in `story/letters.ts`, and nothing else.

## The Other Light (January to April)

**Built.** The first chapter made the new way. It takes about two hours from the letter to the boat, with the ordinary days between, and a little under one of those is the chapter's own. It begins in January, or three mornings after the light, whichever is later.

**What happens.** On a clear night Wren, up too late in the lens room, sees another light, a long way out. It goes on and off. Somebody is answering. Ida knows what it is: the Skerry light, across the water, dark for thirty years. On the old charts there is a thumbprint over it.

Eight jobs. The first of each month starts with something the light says.

| | Job | Who | From | Plastic, and why | Uses | Minutes | Pays |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Shutter slats | Ida | January | PETG, hot from the lamp | Filling the plate | 90 | 40 |
| 2 | Shutter handle | Arthur | January | Nylon, gears in it | Things that move | 95 | 45 |
| 3 | Code wheel | Dev | February | PLA, indoors and light | No hole to measure: the smudged drawing | 60 | 34 |
| 4 | Chart clips | Mags | February | PETG, hard pulling in the wind | The fit: slides | 45 | 30 |
| 5 | Pump flap | Mags | March | TPU, squashes shut | The fit: turns | 50 | 36 |
| 6 | Fog horn reed | Wren | March | ASA, out in all weathers | First layer, which way up: pull length, props width | 70 | 40 |
| 7 | Mooring ring | Noor | April | ASA, out in all weathers | Which way up: pull height, props length | 80 | 44 |
| 8 | A gate handle | nobody asks | April | ASA | Nothing. It is the gate handle again, and you know who it is for by then | 40 | 0 |

**Talking to a light.** Each month it says something, in long and short flashes, and once you have the code wheel you can read it. The page shows the light and a row of letters to fill in, with the wheel in front of it. You follow each letter from the middle of the wheel, short to the left and long to the right, by button or by arrow key, and once you have found a letter you know it wherever it comes up. Dev will read it out if you would rather. The flashes are written down as well, as dots and dashes, so nothing has to be caught in time. The four messages: HELLO. WHO IS THAT. OURS BROKE. COMING OVER. The last is read differently: spray got in front of two of its letters, so the wheel only goes part of the way with those, and you choose between three letters that would all fit by which of them makes sense. A wrong one costs nothing and has something to say for itself. You answer from three choices, and it answers back.

Looking out at it takes you on to when it is properly dark, so it waits for two things. **It waits for a big day** that would be missed that way, says so, and is there as soon as you have been: that is the Pancake Race, the clocks and the Egg Hunt, and not Waking the Trees, which goes on after dark. **It waits for fog**, because nobody can see across the water in it.

**The end of it.** On the first Saturday morning after you have made the handle, which is in April for anybody who keeps up, a small boat comes in. It waits until you go down. Somebody who takes longer misses nothing: the chapter carries on past April from wherever they left it. **Merrin** from the Skerry light, who has never met anybody here, is holding half a gate handle. "I heard you've got a printer." You give them the one you made. They look at it for some time. "We've got a few more things," they say. "Quite a few."

That is the end of the chapter and the way into the next one. After it, Merrin ties up at the harbour on Fridays and has things to say about the island, and nothing there can be visited yet. On Bonfire Night, which is a Friday, Merrin comes up and stands with everybody else. In April the boat's Saturday is usually the Egg Hunt too: the boat is in from first thing and waits, so there is time for both.

## The village plans

Built.

By now you have more money than there are things to buy. Twelve plans, on a board in the post office from the morning after the light. Each needs money and some printing, a bit at a time, and each stays in the village for good.

| Plan | Where | Money | Printing |
| --- | --- | --- | --- |
| A bench that faces the sea | Harbour | 450 | 6 PETG |
| A weather vane | Post office roof | 500 | 4 ASA |
| Lights over the street | High street | 550 | 12 PETG |
| A roof for the last bus stop | High street | 1,510 | 14 ASA |
| Raised beds anybody can reach | Allotments | 1,520 | 16 PETG |
| A new coat for the tram | Tram | 1,530 | 18 ASA |
| A slide by the flats | High street | 1,540 | 18 TPU |
| Stepping stones to the sandbank | Harbour | 1,550 | 18 ASA |
| A bandstand | Pier | 1,560 | 25 ASA |
| A footpath over the hill | Observatory | 1,570 | 28 PETG |
| The village, very small | High street green | 1,580 | 25 PLA |
| Something for the empty plinth | Harbour | 1,590 | 30 Nylon |

Together they are £15,450 and 214 prints. The first three are £450 to £550, so that something is finished in the first morning or two. The other nine are all about £1,500, so that they come at an even pace. They used to run from £120 to £2,300, and somebody with savings finished six of them on the first day and then waited longer each time. Now it is four or five in the first two days, and then one every four or five days. Money sets the pace, and printing fills it. Played by the simulation (`core/src/simulate`), five villages each for the first two and three for the rest, with the light on day 45 to 47:

| Who | The last one is finished | Longest wait between two | More real hours |
| --- | --- | --- | --- |
| Does every order | Day 75 to 79, the end of March | 6 days | 4 |
| Does every order, two villages down the line and the next chapter as well | Day 62, January | 5 days | Under 1, all of it on the way to something else |
| Does every order, and makes everybody a present as well | Day 70 to 74, March | 6 days | 4 |
| Does two orders a week | Day 121 to 123, eleven months after the light | 12 days | 8 |
| Never does an order, and lives on repairs and the stall | Day 281 to 283, not quite three years after the light | 28 days | 17 |

- Six pieces are plain and used in several plans. Twelve belong to one plan only (a gull, a tram number, a fingerpost, ten very small houses), so no two plans are the same printing.
- One that was begun when it cost more, and has all it needs in it now, says so with a “Build it” button. It asks for nothing more.
- You choose the order. Money and prints go in whenever you pass, and what is there is drawn as it grows: pegs and string, half built, done.
- Money and prints can be put in at the board as well as at the place itself. What is printed for a plan goes in your bag and is only ever for that plan, so nothing anybody ordered is used up. Whoever puts the last of it in at the board is taken straight to see it, because nobody should finish a slide from inside the post office.
- Half way through the bandstand, the footpath and the small village, somebody leaves you a note with a question in it: stripes or stars on the roof, a flat stone or a bell by the post, where the tiny you stands. Both answers are good, you can change your mind at the board, and it is built just the same if you never say.
- Done, each does some small thing. Twelve different people sit on the bench by turns and you can sit there in between, somebody waits under the bus stop roof when it rains or snows, the raised beds have something else in them each month, a child goes down the slide after school, the vane points at the day's weather, the lights come on at dusk, there is a tune from the bandstand on dry Wednesday and Sunday evenings, and the stepping stones and the footpath are each a way through. One or two people say something about each, once.
- The small village has a tiny one of every place you have finished. It gets a new one when you finish another. It stands on the pavement by the railings, where there is room for it. A new village or chapter adds its own with a line in `core/src/rules/small-village.ts` and a drawing in `app/src/world/art/plans/tiny.ts`.
- The plinth: you choose what goes on it, from a gate handle, a tram and a cat.

## Letters from away

**Built.** The rules are `core/src/rules/away.ts` with its numbers in `away.json`, the jobs are `rules/parts/away.json`, and the words are `core/src/story/away/`. A letter is kept as nothing but its number, counting from the first one ever: which job it is, who has the pen and what went wrong are worked out from that, so there is no end to them.

Word gets about. From the first Monday after the light, a letter a week from somewhere else with something broken in it.

- **24 of them, each a job like any other**, with a clue, sizes and up to two skills. You print it, and post it at Pat's. No fitting.
- The Monday after, a postcard comes back with what happened. 24 postcards, on the wall of your room.
- What is broken is in the envelope, so it is measured in your own kitchen with the callipers. It is posted over the counter at Pat's, and paid for there: 40 to 52, and a quarter more for a neat one.
- One that is the wrong size, plastic or way up is told on its postcard, with nobody cross about it. The same postcard asks for another go, for no more money, as often as it takes.
- Nothing hurries you. There are never more than two unread on the mat, a chapter's letter goes before them, and no more than two jobs from away are waiting at once, counting one that is on its way back. A Monday there was no room on is caught up on later.
- The wall is a cork board over your bed. It goes up with the first postcard, the first goes in the middle and the rest round it, and there is one place for each of the 24.
- When all 24 have been, they start again with somebody else's name on and a different thing wrong, so there is always one. A place that has written before knows you: it says hello, goodbye and thank you in other words.

## A printer for somebody else

**Built.** The rules are `core/src/rules/sending.ts` with every number in `sending.json`, and the words are `core/src/story/sending/`. It uses the letters and the post office, and there is nothing new to learn.

After the last plan there was nothing worth having for the £400 or £500 a day that still comes in. Now there is always one more thing: you can pay for a small printer to go to anywhere that has written to you.

- Two mornings after the first postcard, the ferry hut writes to ask how you do it, and Pat puts a map up on an easel. Somebody who never mends anything for anywhere else hears from them three weeks after the first letter from away that they read. It is never there before the light. You pick a place that has written, and one or two spools to go with it. It costs £1,000 to £2,200, by how far it has to go, which is two to four days' takings.
- A few days later they write and say what they made first. It is what they had hoped for if you sent the plastic it wants, and something else, just as good, if you did not. They write twice more after that, over the next month.
- Eight of the 24 send you something small they printed, for your own shelf.
- **It never finishes.** You can send a place a second. After two it hands the next on to somebody it knows, and tells you who and what they made.
- The map has a pin for everywhere that has written, and wool to everywhere with a printer. The book has a line for it, of 24.

## January to March

**Built.** The rules are `core/src/rules/small-things.ts` with every number and every place in `small-things.json`, and the words are `core/src/story/small-things/`.

The Other Light has a job or a message now and then, and the days between were a box or another repair. On every ordinary day of January, February and March after the light there is now something small as well. It is nobody's job, pays nothing, takes a minute or two, and is gone the next morning without a word. Somebody who lets three in a row go by only sees Monday's in the line at the bottom, until they do one.

| Kind | What you do |
| --- | --- |
| Blown about | Go round and pick up four of something you made, in any order |
| Frozen up | Somebody gives you a hot flask, and you walk it to something you mended. Still hot, it goes better. Cold, it works too |
| One line | Grit, paint, sow or polish a patch in one line that never crosses itself, as a printer does. "Show me one" helps, as often as you like |
| An evening | After five, somebody thinks of one of the sixty things you mended, and says one thing about it at a time until you guess. Where it is comes first, which leaves three of the six |
| A rattle | Something in a room is rattling. You go up to things and listen, and each says how loud it is from there and which way to try. It sounds quicker and louder the nearer you are |

- Eight of each, so 40. Ice is only for January and February, and paint and seeds are only for March.
- Never the same kind two days running. What you have not had comes first, so the second year is not the first again: there are 36 days in two years, and none of them comes twice.
- They stop a lie-in, they are in the line at the bottom after everything that matters more, and the calendar keeps what you did.
- The book has a line for them, and asks for 12, so nobody has to be there every day.
- To add one, put a line in `small-things.json` and its words beside the others. `check` says what is missing.

## The puzzle of the day

**Built.** The rules are `core/src/daily/`, with every number in `numbers.json`. The page is the bench's own three pages with a different start and a different end (`app/src/pages/DailyPanel.tsx`), and the date is asked for in one place (`app/src/lib/london.ts`).

One small bench puzzle for each real day, the same for everybody, from the morning after the light.

- Three kinds in turn: a plate to pack, a gear board, a drawing with a number missing or, every other time, with half of it missing. Every board takes three gears or four. Made from the date by the rules, and checked by the rules, so there is always one right answer and nothing is fetched.
- **It turns over at midnight in London**, wherever you are. The app asks the phone for the date in `Europe/London` and passes it in. Core never reads a clock.
- On the workbench in your room, in a tin. Done, it says how many you have ever done. **There is no streak, and missing one is never mentioned.**
- "Show me one" puts one more piece where it goes, on a plate or a board, and it still counts. "That'll do" on a wrong one shows you what is wrong with it. "Not now" leaves it as it was until the game is closed. One that is open at midnight is still the day you began.
- The save keeps how many, and which dates are done. A phone with its date turned back finds that date done already, and loses nothing.
- Every tenth gives a finish. Every thirtieth gives a tin of something nobody can name, for the stall.

## The book

Built. One page that adds it all up, behind a button at the end of the notebook's map, from the start of June. May has plenty in it already. It has a line each for repairs, neat repairs, your house, side quests, the three villages, presents, drawings, finds, ducks, big days, postcards, printers sent, plans, chapters and the small things from January to March: 356 things today. Each has its count, what you get for finishing it, and where to go for more: a place, a day or somebody to talk to, and never the name of anything you have not heard of. Something you have not heard of yet is left off, and the page says how many lines are blank.

- Letters mended and puzzles done have no top. They are shown as plain numbers and the book is full without them.
- It counts only what this version of the game has, so when something is added it goes down from full, and says so kindly: "There's more now." If something you mended has given way since, it says that instead. Either way the lines that are not full are at the top.
- 22 in a hundred, 38, 69 and all of it each give a new plastic for the handheld: **wood, silk, glow, brass**. Never sold, and never taken back. Somebody who does everything at home has silk in the last fortnight before the light comes on. It was at half, which nobody like that reached until after the ending.
- **All of it**: everybody is at the garden gate in the morning, each with one thing to say. It begins as you come down the path, with all of them in sight, and afterwards the line at the bottom sends you to six of them. Pat has counted. "That's everything," says Pat. "So far." Then the page says plainly what still changes: the letter on Monday, the puzzle every day, the big days, and whatever Dov has washed up. It says nothing about what is coming next, because that would be a promise. They wait for a morning that is not a big day, and come back the next one if you never went out.
- **Nothing in it can be missed for ever.** A big day counts once you have been, whichever year and however it went. A present counts whether or not it was the right one. A neat repair can be done again. Somebody who finished a side quest, a village or their own house before there was a drawing in it is given the drawing when their village is opened.
- A robot that does everything has all of it after about two and a half years in the village. The postcards are last, because there is only one a week.

To count something else, add a line to `bookRows` in `core/src/rules/book.ts` and its words to `bookWords` in `core/src/story/book.ts`, and say where to go for it in `core/src/play/book-next.ts`.

## Tests

- Every chapter can be reached, begun and finished by a robot, in order, and none needs a later one.
- A chapter added to a finished village brings one letter the next morning, and never a second.
- A save made before a chapter existed opens, and the book goes from full to not full.
- The Other Light never begins before the ending, nor before January.
- Each message can be read with the wheel, and with the flashes written down.
- A plan takes money and prints a bit at a time, never more than it needs, and is built for good.
- No letter from away comes twice before all 24 have come once.
- The puzzle is the same for two phones on the same date, different the day after, and has exactly one best answer for each of 400 dates.
- 23:59 in London and 00:00 in London are two puzzles, in winter time and in summer time, on a phone set to Tokyo.
- The book reaches all of it, and only when all of it is done.

## Done when

A robot that has done everything still has something new to do on six days out of seven, for ever.

**Not quite, 28 December 2026.** Everything on this page is built. A robot that had filled the whole book (day 219) went on for the 201 days after it, to the end of the fifth year:

| Days with | Share |
| --- | --- |
| A letter, a big day or one of the small things from January to March | 70% |
| Any of those, or a new card on the notice board | 99% |
| Somebody who wants another of something | Every day |

So there is always something to do, and it is new on six days out of seven only if a new card counts as new. By the simulator's own rule it does not, because there is one nearly every day. What there is on five days out of seven is the letters, mostly. The puzzle of the day is not counted: it goes by real days. January to March have something every day. April to June are the thin part, with something on about one day in two.
