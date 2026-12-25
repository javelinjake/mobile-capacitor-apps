# Version one: one starter, his bakes, his family

Status: built
Size: large
Summary: The whole game in the spec: one starter each, feeding, five bakes, giving half away by link, the family tree, the orphans' shelf, 14 jars and the one purchase.

Built on 24 and 25 December 2026 from the supplied [specification](../reference/SPEC.md) and the ten boards on the
owner's design canvas.

## The build order was not followed

The spec says to put a plain web page in front of ten people first, and to stop if fewer than three pass a piece on
within a week. Everything up to the shop is written instead. **Nobody has played it, and none of the finish lines that
need people or phones has been crossed:**

| Step | Still to do |
| --- | --- |
| 1. A web page and ten people | Put the web build and the api online, send ten people a link, wait a week, then run `pnpm --filter @ld/api-mother-dough family:numbers`. Three or more passing a piece on is a yes |
| 2. The jar | See whether people check it without a reminder |
| 3. The family | Done: a family of 20, and one of 3,000, are read in under a second (`family.spec.ts`) |
| 4. Baking and jars | Done |
| 5. Keeping it kind | Somebody else has to try to break it |
| Shop, closed test, launch | The store listings, the RevenueCat product, a real phone |

## What is in it

- **The jar needs no server.** `stateAt` works out how he is from when he was last fed. He can be fed with no signal,
  and a copy goes to the server when there is some.
- **The server has starters and gifts**, as the spec says, and two more: `keepers` (who has which starter, and what he is
  called) and `name-reports`. A deleted player's keeper goes, and the starter stays, so the tree never breaks.
- **Guests only.** Opening a link makes no account. Taking him home makes a guest.
- **Every check in the spec's table** is a test, and so is "a starter left for two days".

## Where it differs from the spec, or fills a gap

| Question | What was done |
| --- | --- |
| How long he takes | Seven hours, give or take 50 minutes for flour, 45 for water and 25 for the day's warmth, so five to nine |
| After he sinks, before he is hungry | A sixth mood, "settled", with a word of its own |
| Feeding in the first hour | Not possible: "Full for now" |
| Slow him down, turned on half way | He stays at the level he was |
| Focaccia's "two days running" | Allows a day between when he is slowed down |
| Generation | Counts splits from the founder. A founder is not counted among the living |
| Living | Fed within a fortnight, or in the fridge. Nobody is ever called dead |
| A gift nobody opens | Goes on the shelf by its date, with no timed job. The link still works until somebody takes the piece |
| The shelf is empty | A piece of a founder in the biggest family smaller than 60 |
| A reported name | Hidden from the person who reported it at once, and from everybody after three different people |
| Whose piece it is | The gift says what the starter is called, never who sent it: no person's name is ever asked for |
| The label | Stuck to the glass, always in the same place. The board moves it with the dough |
| Reminders | Asked about once, after the first feed. One due at night waits for morning, and is dropped if it is no longer true |
| The 11 paid jars on the web | Shown, not sold |
| Added to Settings | Vibration, change his name, delete him, what we keep, restore the purchase |
| A guest's sign-in | Lasts a year, so eight weeks in the fridge does not lose him |

## Known limits

- **A starter taken home in a browser can't move to the app.** Each is its own guest. The gift page points to the stores
  before he is named, once their addresses are set.
- **Links open the web page, not the app,** until the domain is chosen and set as `hostname` in `app.meta.ts`.
- **The words of the 12 founders are drafts.** The spec gives Moira in Leeds. The other eleven are the owner's to write
  ([where](../reference/looking-after-it.md)).
- **Which jars somebody owns lives on their phone.** The server accepts any look, since a look harms nobody.

## Checked

- Two pretend players in a browser against the real api and database: one adopted an orphan and split him, the other
  opened the link, fed him, lost their save and got him back, then deleted him. The first one's tree kept the jar.
- Every screen and every mood, in the browser at three sizes (Chromium, not Safari), with axe (WCAG 2.1 A and AA), for 44 px buttons and for 15 px words.
- Not checked: any real phone, a screen reader used by a person, sound by ear, and the purchase against a real store.
