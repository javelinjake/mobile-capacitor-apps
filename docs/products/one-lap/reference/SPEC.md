# One Lap: the supplied build spec

Summary: The supplied build specification (24 December 2026), kept as written.

> Kept as supplied, copied from the owner's document into Markdown. Where this repo and the spec differ, the repo wins:
> [version one](../archive/2026-12-24-version-one.md) lists each difference. The designs it points to are on the owner's
> design canvas.

## The game on one page

Everybody in the world gets the same new track each day. You drive it as often as you like, your best lap counts, and your mates’ ghosts are on the track with you.

| Part | Decision |
| --- | --- |
| Player | Groups of friends who already share a daily word game, and anyone who likes shaving a tenth off |
| One lap | About 23 seconds when it’s driven well, 33 for most people |
| You steer | Left and right. The car keeps its own speed. |
| Failing | You can’t crash out. Run wide and the sand slows you to a crawl. |
| Why come back | A new track at midnight, and a group table that starts again every Monday |
| Price | Today’s track free, for good. £3.99 a season for past tracks, lap data and car colours. |
| Platforms | iPhone and Android, plus today’s track in a browser |
| Built with | TypeScript and a canvas in the existing Capacitor monorepo, with Postgres on Neon |

In version one: one car, 90 tracks made by code, ghosts, groups by link, a daily and a weekly table, laps checked on the server, a share card, eight car colours.

Not in version one: car upgrades, live racing, a track editor, a world table, other vehicles.

## Rules

### Driving

- Hold the left or right half of the screen to turn. Let go to straighten up. Hold both and nothing happens.
- The car speeds up by itself to about 235 units a second. There’s no brake and no button for more.
- Turning costs speed, because the tyres slide a little before they grip. The quickest way round is the smoothest.
- The track is 42 units wide. Go past the edge and you’ve got less than half the grip and power until you’re back.
- Get properly lost, more than two track widths out, and the car’s put back where it left, almost stopped.
- Cutting across the middle doesn’t work. The game only looks for you on the bit of track just ahead.

### Laps

- The clock starts as the car crosses the line, already rolling, and stops when it’s been all the way round.
- Again is one tap, and the car’s moving inside half a second. This matters more than anything else on the results screen.
- Your ghost is your best lap today. Up to three mates’ ghosts can be on at once.
- “0.14 up” compares you with your best at the same point on the track, not the same moment.

### The day and the week

| Thing | Rule |
| --- | --- |
| New track | Midnight in the UK, for everyone |
| A lap started before midnight | Still counts for that day |
| Points | With seven people in a group, first gets seven, second six, and so on. Nobody gets points for a day they didn’t drive. |
| Ties | Whoever set the time first |
| Week | Monday to Sunday. The winner’s car gets a gold wing for the next one. |
| Group size | 2 to 20. You can be in as many as you like, with one lap counting in all of them. |

## Screens

Thirteen boards and a playable week are on the One Lap page of the design canvas. Each link opens that screen.

| Screen | What it’s for | What to build |
| --- | --- | --- |
| Playable week | Seven real tracks and three ghosts | The tested car, track maker and drawing code. Port these first. |
| Home | Today’s track, your best, who’s ahead | Drive is one tap from opening the app |
| How to steer | Teach two thumbs once | Goes away after the first corner |
| Driving | The main screen | Canvas above, clock and table below |
| New best | Say what changed | Time, how much quicker, who you passed, Again |
| Today’s table | Pick a rival | Tap a name to race that ghost |
| This week | The longer game | Points by day, last week’s winner |
| Groups | Start or join | A link does it. The code is for reading out loud. |
| Past tracks | What a season buys | Maps drawn from the same points the car drives on |
| Garage | Car colours | Looks only, and it says so |
| Buy the season | One price, no renewal | Reached from past tracks and the garage |
| Settings | View, steering, slower car | Turning view or still map |
| Share card | Bring someone in | The link opens today’s track against your ghost |
| Colours, type and parts | The pieces | Colour values, cars, kerbs, maps |

The logo and app icon are on the first set of boards.

## Content

The tracks make themselves. The people-work is naming them and choosing which day each one lands on.

### The week

| Day | Feel | Points | Tightest bend | Distance round | A quick lap |
| --- | --- | --- | --- | --- | --- |
| Monday | Quick and open | 9 to 12 | 48 | 3,900 to 5,000 | 20 to 23 seconds |
| Tuesday to Thursday | Mixed | 12 to 15 | 36 | 3,900 to 5,000 | 21 to 26 seconds |
| Friday | Short and fiddly | 14 to 17 | 36 | 3,600 to 4,300 | 20 to 25 seconds |
| Saturday | Long | 12 to 15, on a bigger field | 36 | 4,800 to 5,600 | 25 to 31 seconds |
| Sunday | Long and fiddly | 14 to 17, on a bigger field | 36 | 4,600 to 5,600 | 25 to 30 seconds |

Each day’s settings made 60 good tracks out of 60, and the slowest robot finished them all.

### Names

Names do a lot of work: people will say “did you do Goose Lane?” So write them by hand after looking at each map. Twelve to start with:

Harbour Hairpins, Goose Lane, Cooling Towers, Back of the Quarry, The Long Way Round, Sunday Drive, Chalk Pit, The Gasworks, Pier End, Mill Race, Two Bridges, Back Straight.

Use made-up British places. Never a real circuit’s name or shape.

### Car colours

| Free | With a season |
| --- | --- |
| Marigold, Gulf coast, Racing green, Pit lane | Grape, Pavement, Watermelon, Midnight |

### Messages

| When | What it says |
| --- | --- |
| Someone takes first place from you | Leah’s just gone 0.03 quicker than you. |
| You haven’t driven, two hours left, and you’re in the week’s top three | Chalk Pit closes at midnight. You’re on 18 points. |
| Monday morning, for the winner | You won the week. Enjoy the gold wing. |

One a day at most, and all three can be turned off.

## The car and the track maker

Both are built and working in the playable week. The maker produced 200 good tracks from 200 numbers, throwing away about 14 tries for each one it kept.

### How a track gets made

*(A diagram in the original: how one day’s track gets made. The code is `core/src/track/make-track.ts`.)*

Make a season’s tracks in one go, look at all 90, and save them. Nothing should be made on the day.

### How long a lap takes

Three robot drivers drove all 200 tracks. They look a little way ahead and hold left, right or neither, like a thumb would.

| Driver | Reacts every | Middle lap | Nearly all laps | Time off the track |
| --- | --- | --- | --- | --- |
| Quick | 0.05 seconds | 22.7 seconds | 21.5 to 24.3 | None |
| Ordinary | 0.15 seconds, and drifts off sometimes | 32.8 seconds | 29.5 to 36.8 | 14% |
| First go | 0.28 seconds, and often drifts off | 60.8 seconds | 55.1 to 66.5 | 46% |

Every robot finished every track, so nobody can get stuck. A first go taking a minute is on the slow side. If real people do the same, widen the track before slowing the car.

### The car’s numbers

| Setting | Value | What changing it does |
| --- | --- | --- |
| Top speed | 235 units a second | Higher makes corners arrive sooner, not just laps shorter |
| Push | 150 | How quickly speed comes back after a slow corner |
| Turning | 3.1 radians a second | Higher feels twitchy |
| Grip | 7.2 | Lower means longer slides |
| Off-track power and grip | 45% | The price of a mistake |
| Steering smoothness | 9 | How fast the wheels follow your thumb |

The game runs at 120 steps a second whatever the screen does.

## Money

Today’s track is free every day, for as long as the game runs. A season sells the days you missed.

| Free for good | £3.99 a season |
| --- | --- |
| Today’s track, any number of laps | All 90 of the season’s tracks, whenever you like |
| Groups, ghosts, both tables | Corner-by-corner times against any mate |
| Four car colours | Four more |

- A season is three months: Winter runs from 1 December to 28 February.
- It’s one payment with no renewal. Tracks you’ve bought stay yours.
- Nothing for sale makes the car faster. Say it in the garage and on the store page.
- The buy screen is reached by tapping a past track or a locked colour. It never appears after a lap.
- No ads.

## How to build it

The car is one plain function that moves it forward by a 120th of a second. The phone runs it to play, and the server runs the same one to check. That’s the whole trick to a table nobody can cheat.

### Laps that can’t be faked

The phone never sends a time. It sends what your thumbs did: a list of moments and directions, such as “step 212, left”. The server drives the lap again from that list and works out the time itself.

This was tested on 92 tracks, and every replay finished on the same step in the same spot. A lap is a few hundred changes, so it’s one or two kilobytes.

Two rules keep it true:

- Only plain sums, square root, smallest and largest inside stepCar. Those give identical answers on every phone. Math.sin and Math.atan2 don’t have to.
- The server sends the track as points. Making a track uses sine and cosine, so make it once, round to whole numbers, and save it.

The server also says no to a lap over two minutes, or changes that aren’t in order. Someone could still write a robot that drives well. In a group of friends that’s a small risk, and it’s the reason there’s no world table.

### Where it lives

```text
apps/one-lap/
  src/screens/        one file per screen in the table above
  src/track-view/     the canvas: camera, kerbs, cars, name tags, small map
  web/                today's track in a browser, for shared links
  server/             functions listed below
  scripts/make-season.ts   makes 90 tracks, checks them, draws a contact sheet
packages/lap-engine/  stepCar, startCar, makeTrack, replay. No screen, no network.
packages/daily/       midnight, streaks of days, groups, weekly tables
packages/game-kit/    shared: buying, share pictures, settings rows, seeded random
```

packages/daily is the same job Undisclosed Fee already does. If that code’s settled, lift it out instead of writing it twice.

The tested code sits above class Component in project/ol-00-play.dc.html on the design canvas.

### Data

```ts
type Steer = -1 | 0 | 1
type Track = { date: string; name: string; points: [number, number][] }     // whole numbers, 6 apart
type Lap = { trackDate: string; changes: [step: number, steer: Steer][] }
type Car = { x: number; y: number; hx: number; hy: number; vx: number; vy: number; steer: number; at: number; far: number; t: number }
```

```sql
create table track (day date primary key, name text not null, points jsonb not null);
create table person (id uuid primary key, name text not null, device_key text unique not null, colour text);
create table lap (person_id uuid references person on delete cascade, day date references track,
                  steps int not null, changes jsonb not null, set_at timestamptz default now(),
                  primary key (person_id, day));
create table crew (id uuid primary key, name text not null, code text unique not null);
create table crew_member (crew_id uuid references crew on delete cascade, person_id uuid references person on delete cascade,
                          primary key (crew_id, person_id));
```

One row per person per day. A quicker lap replaces it, a slower one’s thrown away.

### Server functions

| Call | What it does |
| --- | --- |
| GET /track/:day | Today’s points and name. Never tomorrow’s. |
| POST /lap | Replays it, keeps it if it’s quicker, hands back the new table |
| GET /crew/:id/today | Times, and the changes needed to draw each ghost |
| GET /crew/:id/week | Points by day |
| POST /crew, POST /crew/join | Start and join |

### The heart of it

```ts
export function replay(track: Track, changes: Lap['changes']): number | null {
  const car = startCar(track)
  let next = 0, steer: Steer = 0
  while (!car.done) {
    if (car.t > 120 * 120) return null                    // two minutes: not a real lap
    while (next < changes.length && changes[next][0] === car.t) steer = changes[next++][1]
    stepCar(car, track, steer)
  }
  return car.t                                             // steps. Divide by 120 for seconds.
}
```

Ghosts use this too. Replay a mate’s changes on the phone and draw the car at each step, so there’s nothing extra to store.

### Drawing

A canvas, redrawn every frame. Draw the track once as a path and stroke it four times: shadow, white edge, red dashes, tarmac. The view turns with the car so left is always left. Smooth that turn, or people feel sick.

### If the signal drops

Everything about driving happens on the phone. Keep the best lap, and send it when there’s signal. If that’s after midnight, the server accepts it for up to an hour and marks it late.

## Access, sound, privacy and the store page

### Access

- Still map stops the view turning. It’s also what you get if the phone is set to less movement.
- Slide steers with one thumb anywhere, for people who can’t hold with two.
- Slower car runs at three-quarter speed. Those times go in their own table, so nobody has to explain themselves.
- On a keyboard: left and right arrows, Space for Again.
- Kerbs can swap red and white for black and yellow. Ahead and behind always say “up” or “down” as well as showing a colour.
- Engine note and kerb rumble pan left and right, so you can hear which side you’re running wide on.

This game can’t be played without sight, and the store page shouldn’t suggest it can. The tables and results do read out properly.

### Sound

One engine note that rises with speed and dips in a slide. Kerbs rumble. Your ghost makes a quieter version of your own engine, so you hear yourself getting away. No music by default.

### Privacy

A first name, a car colour, your laps. No email, no contacts, no tracking across apps. Leaving a group hides your times from it. Deleting your account removes your laps. Six anonymous counts, off until allowed: day_opened, lap_finished (which number), best_beaten, crew_joined, season_seen, season_bought.

### Store page

| Field | Text |
| --- | --- |
| Name | One Lap |
| Subtitle | A new track every day |
| First line | Same track. Same car. Your mates. Midnight. |
| Pictures | 1 chasing Leah’s ghost, 2 a new best, 3 the week’s table, 4 a wall of maps, 5 the big yellow car |
| Search words | racing, daily, time trial, ghost, lap, friends, arcade, top down |

Hot Lap League is the nearest rival, with ghosts and far more tracks. Lead with the one thing it doesn’t do: everyone on one track, for one day.

Nobody’s checked the name for trademarks. “One lap” is ordinary racing language, so other apps may use it too.

## Tests

One promise sits above the rest: the same thumbs give the same lap, on every phone and on the server.

### How one works

```ts
describe('replaying a lap', () => {
  it('gives exactly the time the phone saw', () => {
    // 1. Set up: a real track, and a robot that drives it and writes down its steering
    const track = loadTrack('harbour-hairpins')
    const { steps, changes } = driveWithRobot(track)

    // 2. Do one thing: drive it again from the steering alone
    const again = replay(track, changes)

    // 3. Check: the same number of steps, not nearly the same
    expect(again).toBe(steps)
  })
})
```

- describe names the promise. it says one thing that must be true.
- driveWithRobot is the driver from the prototype. It steers the same way every time, so the test never depends on luck.
- toBe means exactly equal. toBeCloseTo would hide the very bug you’re looking for.

To prove it works, change the grip to 7.3 between the two lines and watch it go red.

### The tests to write

| Check | Why it matters |
| --- | --- |
| Replay matches on all 90 of the season’s tracks | The table depends on it |
| The same replay in Safari, Chrome and Node gives the same steps | Phones and servers use different engines |
| 60, 90 and 120 frame screens give the same lap | Better phones mustn’t be faster |
| Cutting across the middle never counts as a lap | The first thing anyone tries |
| Driving backwards over the line doesn’t finish | The second |
| Every track passes the checks when loaded from the database, not just when made | Rounding could break one |
| A lap started at 23:59:50 counts for that day | It’s in the rules |
| Points when two people tie, and when nobody drives |  |
| A slower lap never replaces a quicker one |  |
| Tomorrow’s track can’t be fetched today | Somebody will look |

### Checking a season

make-season.ts drives every track with all three robots. A track gets in if the quick one takes 19 to 31 seconds, the first-go one finishes, and it doesn’t look like any of the last ten.

### Checking the real thing

Two Playwright tests: finish a lap with recorded steering and see the time in the table, and open a shared link in a clean browser and see the sender’s ghost.

## Build order

Seven tracks and one group chat will tell you nearly everything. Each step has a finish line, and the next one waits until it’s crossed.

| Step | Build | Finished when |
| --- | --- | --- |
| 1. The car | lap-engine, one track, a phone, two thumbs | Five people each take more than 20 laps without being asked |
| 2. One week by hand | Seven tracks on a web page, times typed into a group chat | Somebody drives on all seven days |
| 3. Checked laps | Server replay, today’s table, groups by link | A made-up lap is refused, and a real one appears in under a second |
| 4. Ghosts | Mates’ ghosts, your own, up and down | People talk about being passed, not about times |
| 5. The week | Points, gold wing, messages, share card | A group plays a second week |
| 6. A season | 90 tracks made, checked, named and dated | You’ve looked at all 90 |
| 7. The shop | Season purchase, past tracks, corner times, colours | A test purchase and a restore both work |
| 8. Comfort | Still map, slide, slower car, kerb colours | Someone who gets motion sick drives ten laps |
| 9. Closed test and launch | Crash reports, older phones | 14 days with testers and no crash left open |

Steps 1 and 2 are mostly built. The playable week already has seven tracks, so step 2 needs only a group chat.

For step 9, a personal Google Play account opened after 13 November 2023 needs at least 12 testers opted in for 14 days in a row.

## Still to decide, and how to start

### Decisions

- Does the view turn with the car by default, or stay still? Test both on five people.
- Midnight in the UK for everyone, or each person’s own midnight? One clock is assumed, because it keeps ghosts fair.
- Is 23 seconds the right lap, or would 40 feel like more of a race?
- Is Undisclosed Fee’s group and table code ready to share?

### First prompt for Claude Code

Put this document in the repo as docs/one-lap.md, start in planning mode, and paste:

```text
Read docs/one-lap.md. We're building One Lap in this Capacitor monorepo.

Build step 1 only: packages/lap-engine, and one screen that drives it.
- Design: https://claude.ai/artifact/ADb47F2Dc3ASLYXKZAU6ko (page "One Lap", boards ol-02, ol-03 and ol-13)
- Tested code: in that artifact, read project/ol-00-play.dc.html. Everything above
  "const DAYS" is plain JavaScript: the random numbers, the track maker, the car and a
  robot driver. Port it to TypeScript with every number unchanged.

Write the replay test from the Tests section first and show me it failing. Inside stepCar
use only + - * /, Math.sqrt, Math.min, Math.max and Math.abs (no ** either), and add a lint rule that fails the build if anyone uses
another Math function in that file.

Then draw Harbour Hairpins (seed 2) on a canvas with two-thumb steering, a clock and Again.
No server, no groups, no menus.
```

If your coding tool can’t open the design link, download the canvas and put the files in docs/design/.
