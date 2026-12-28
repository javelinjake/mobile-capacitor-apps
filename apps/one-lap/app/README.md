# One Lap

One new track a day, the same for everyone. Hold left, hold right, and only your best lap counts. Three stars to win on every track, and 50 levels that never close. Product documents are in `docs/products/one-lap/`; the server is `../api`.

## Run

```bash
pnpm --filter @ld/app-one-lap dev              # pretend mates on the phone, nothing else to start
pnpm --filter @ld/app-one-lap test:unit
pnpm --filter @ld/app-one-lap test:e2e         # the full suite, on your machine
```

On a keyboard: left and right to steer, Space for Again, Escape to pause.

Against the real server:

```bash
pnpm db:dev
pnpm --filter @ld/api-one-lap cms:migrate
pnpm --filter @ld/api-one-lap cms:tracks       # loads every season's tracks, and the levels
pnpm --filter @ld/api-one-lap dev
VITE_DATA_MODE=live pnpm --filter @ld/app-one-lap dev
```

`E2E_LIVE=1 VITE_DATA_MODE=live pnpm --filter @ld/app-one-lap test:e2e live` then has two people race a real lap against it.

## The one promise

The same thumbs give the same lap on every phone and on the server. The phone sends steering and never a time; the server drives the lap again and works the time out. So:

- `stepCar` (`../core/src/car/step-car.ts`), the road it drives on (`track/loop.ts`) and `replay` use only sums and `Math.sqrt`, `min`, `max`, `abs`, `round` and `floor`. Lint fails on anything else there.
- The numbers in `car/numbers.ts` cannot change once people have raced: old laps would no longer replay to their time.
- `STAR_TIMES` (`../core/src/stars/star-times.ts`) decides how many stars everybody already has, because stars are worked out from times and never stored. Change it and they all move.
- Tomorrow's track is nobody's business. `@ld/one-lap-content` holds the whole season, so only the server's import, the mock and tests may read it. A live build that contains it fails (`devOnly` in `vite.config.ts`).

## Where things are

- Rules, tables, stars, cups, seasons and words: `../core` (`@ld/one-lap-core`). Pure, with no React. The tracks and their names: `../content`.
- `src/features/drive`: driving. `lap-under-way.ts` turns frames into steps and writes the steering down, `thumbs.ts` is the steering, `paint.ts` draws the road and the cars, `use-drive.ts` ties them to the picture and the sound, `line-up.ts` decides who is on the road with you, pace car included, `result-words.ts` and `star-news.ts` say what a lap was worth, and `after-lap.ts` which buttons come next.
- `src/features/{home,levels,table,week,crews,past,garage,season,corners,share,settings}`: the other screens. None of them knows about another.
- `src/lib/race`: everything asked of the server (`race.live.ts`, and `mock/` for the pretend one), your laps on their way to it (`lap-queue.ts`), who is where (`standings.ts`), and your stars on the levels (`level-list.ts`).
- `src/lib/{shop,share,push,sounds}`: the season purchase, links and the picture, messages, and every sound, made in code.
- `src/assets/controls.css`: the buttons and switches.

## Builds

`VITE_DATA_MODE=mock` is the playtest build: pretend mates, a pretend purchase, and playtest tools in Settings (go to tomorrow, have the season, open the next cup). `VITE_DATA_MODE=live` is the store build. See "Test APKs" in the repo's `AGENTS.md`. Setting up the server, the shops and messages: `docs/products/one-lap/reference/GO-LIVE.md`.
