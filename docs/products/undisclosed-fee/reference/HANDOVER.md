# Undisclosed Fee: handover

Summary: Handover of the daily football rarity game: how to run it and what was built.

The daily football rarity game, built on branch `feat/undisclosed-fee` from the product spec ("Undisclosed Fee:
product spec and MVP scope") and the "App screens" page of the design canvas. Nothing is pushed or deployed.

## Run it

```bash
pnpm --filter @ld/app-undisclosed-fee dev                 # the app on the mock: plays offline with computer mates
pnpm --filter @ld/app-playground dev                      # every shared component, in every theme
pnpm db:dev -- undisclosed_fee                            # Postgres for the api
pnpm --filter @ld/api-undisclosed-fee cms:migrate && pnpm --filter @ld/api-undisclosed-fee cms:seed
pnpm --filter @ld/api-undisclosed-fee dev                 # the api on :3001
VITE_DATA_MODE=live pnpm --filter @ld/app-undisclosed-fee dev   # the app against it
pnpm --filter @ld/api-undisclosed-fee test:integration    # the server rules, against a real Postgres
pnpm --filter @ld/app-undisclosed-fee test:e2e            # the main journey on the mock
```

The offline playtest APK is built as in `AGENTS.md` ("Test APKs"). Settings has the playtest tools: mates play now,
add computer mates, skip an hour, skip to tomorrow.

## Where things are

| Part | Path |
|---|---|
| Rules (fees, timing, tables, story cards, calendar, content format) | `apps/undisclosed-fee/core/src` |
| Seed content: 25 questions over 5 rotating matchdays, 718 people | `apps/undisclosed-fee/content` (`generator/build-seed.cjs` writes `data/`) |
| Api actions | `apps/undisclosed-fee/api/cms/actions` (`/quiz`, `/profile`, `/league`) |
| Timed notifications and the weekly result | `apps/undisclosed-fee/api/cms/quiz/cron.ts` (`/api/cron/quiz-tick`, every 5 minutes) |
| Event notifications | `apps/undisclosed-fee/api/cms/quiz/notify.ts` |
| Screens | `apps/undisclosed-fee/app/src/features/{quiz,leagues,reveal,profile}` |
| In-browser mock | `apps/undisclosed-fee/app/src/lib/game/mock` |
| Theme | `apps/undisclosed-fee/app/src/assets/theme.css` (studio) |

Shared pieces built for it, usable by any app: see `docs/shared-packages.md` (Banner, Ticker, Countdown, TimerBar,
RankList, CompareGrid, CardStepper, Combobox, NotificationSettings, CopyField, clock hooks) and `docs/backend.md`
(serverNow, defineCron, invite codes, group join and leave, server notifications with quiet hours and a daily cap).

## Rules the server keeps

- Answers never reach the app. Questions and matchdays are admin-only; a question is sent when it is served, and its
  clock starts then. The suggestion pool is every person on file, ranked by fame, never by the question.
- An answer after 30 seconds (plus 3 seconds for slow connections) is a panic buy. A game started before midnight
  counts for that day; whatever is not answered 15 minutes after midnight becomes panic buys.
- One game a day per account. A fee is fixed when signed; an accepted answer report is the only change.
- A league's answers show only to members who have finished the day, or once it has closed. Spends of mates yet to
  play are hidden from the table. The same gate covers every valid answer to a question (`/quiz/answers`).
- A nudge is one per mate per day, sent at once, and used up only when it went. Quiet hours and a mate's switch still
  apply, and the nudger is told; nudges sit outside the 3-a-day cap.

## Decisions and divergences

- **Midnight reset**, as decided on 2 December. Weeks run Monday to Sunday, UK time.
- **The weekly result push goes on Monday at 08:00**, not Sunday night: the week is only final at midnight, and a
  push then would land in everyone's quiet hours.
- **Fees come from the seeded share of players**, an estimate per answer in the content. Measuring real shares from
  answers given is part of the sourcing work.
- **All-time table** is left for v1.1, as the spec's MVP table says. Settled weeks are stored (`league-weeks`) so it
  can be built.
- **Invite before install** opens the web game, which is the full game. Carrying an invite through a fresh store
  install needs a third-party service; after installing, the mate taps the link again.
- **Guests can join leagues.** Settings offers to save the account, which keeps leagues and results on every device.
- **Push is native only.** Browser players see the in-app ticker and tables.
- **After playing, every valid answer is open** (with its fee, yours marked, and who picked it), not just the
  cheapest few. Anyone who has finished could pass the list to a mate who has not; accepted for the fun of it.
- **Share is who has played**, by name, with no spends or answers, so it can go to the group chat before anyone has
  finished. The result card with spends was dropped.
- **No outbox.** Answers are timed by the server, so the game needs a connection; every other screen opens from the
  cached copy.

## Content notes

The seed questions were checked against the sources listed in each question. Points to check before launch:

- Two answers rest on 2025–26 events taken from fetched pages: Arteta for "managed a Premier League title winner"
  and Havertz's goal in the 2026 Champions League final.
- "Sent off for England before 2024" rests on one source (englandstats.com).
- Leicester 2015–16 and Blackburn 1994–95 appearance lists come from Wikipedia's tables only.
- The 2010 World Cup counts all joint top scorers (Müller, Villa, Sneijder, Forlán).

## Before release

1. A Firebase project with the iOS and Android apps for each bundle id, the files in
   `apps/undisclosed-fee/app/firebase/<env>/`, the APNs key uploaded, `capabilities.push: true` in `app.meta.ts`,
   `@capacitor-firebase/messaging` in the app's `package.json`, and `FIREBASE_SERVICE_ACCOUNT_JSON` on Vercel. Until
   then push is off and the app says so.
2. `CRON_SECRET` on Vercel, so `/api/cron/quiz-tick` runs every 5 minutes (Vercel Pro) and `/api/cron/cleanup` daily.
3. A domain in `app.meta.ts` `hostname`, `appleTeamId` and the Play signing fingerprints, so invite links open the app.
4. Real content through the sourcing tool, in the format in `core/src/content.ts`, imported with `importContent`.
5. A real app icon (the one in `app/resources` is a placeholder), privacy and terms pages, and a trademark and store
   search on the name.
6. Someone to read `answer-reports` in the admin. To accept one: add the person to the question's answers (and to
   People if missing), then set the report to accepted, with `acceptedPerson` if the player could not pick them.

## Playtest feedback, 2 December

What changed after the first phone playtest, and what is still to check on a real phone:

- The answer box is at the bottom of the question screen with suggestions opening upwards. iOS uses
  `keyboardResize: 'native'` so the screen shrinks with the keyboard; checked on the Android emulator, not yet on an
  iPhone.
- Haptics: a tick on every press and a building buzz over the last ten seconds (light, medium, heavy, then a double
  beat). Emulators do not vibrate, so how it feels is untested.
- The bottom inset reads Capacitor's injected Android insets as well as `env()`; check the tab bar with 3-button
  navigation on a real Android phone.
- "Full time" became transfer-window words: "Deals done" on Today once you have played, and "Deadline day" for the
  reveal and the end-of-day notification. The notification type's id stays `full-time`, so saved settings keep
  working.

## Misses

A panic buy now says what kind of miss it was, with a short tag for the grid and a joke for the signing screen,
the reaction sheet, the answers sheet and the panic-buy story card (`core/src/misses.ts`, words in
`config.misses`):

- `late` (Fax late): out of time or gave up. `wrong-job`: a manager for a player question or the other way round.
  `wrong-question` (Mix-up): a valid answer to another of the day's questions. `big-name` (Vanity): wrong, and at
  least `misses.bigNameFame` well known. `flop`: anything else. `joint-bid`: two or more league mates made the same
  wrong pick (reveal only; the line names the others).
- A miss only names a question the player has already answered, or any once their day is over, so the joke never
  gives away an answer to a question still to come (integration test in `quiz.spec.ts`).
- The line is picked from day, player and question, so every mate sees the same joke. New jokes are a config edit
  in the admin; a tag must fit a grid cell (10 letters).

## Playtest feedback, round two

- **Stories.** `CardStepper`'s Next button is hidden on a touch screen (`pointer-coarse:hidden`); it stays for a mouse.
- **Answers grid.** `CompareGrid`'s sticky offsets now match where the label and pinned columns sit, so they do not
  slide over the table's 4px spacing before sticking. `rowHeader` heads the labels ("Qs").
- **Share card.** `TableResponse.closesAt` comes with the table's `now`, and the card's countdown uses only those two
  (`whoPlayedCard` in `lib/share/who-played-card.ts`). It used the phone's clock, which was days out after the playtest
  tools moved the game's clock. No "(me)", and a "Rich leads" line with no spend.
- **A mate's five.** On today's table a played row opens that member's signings (`MateAnswers`, from the reveal, so the
  server still refuses anyone who has not finished). `SigningList` is the one list for your window and theirs.
- **Day and Week.** The list is keyed by the view its rows are for, so every row slides in on a switch. Rows read
  `data.view`, not the tab, while the other view loads.
- **Members.** `/leagues/:leagueId/members` lists everyone; the admin removes a member there, after a confirm. League
  settings links to it.
- **Several leagues.** `MatesLink` asks which league when there is more than one, and the reveal has a league
  switcher (`SegmentedControl` with `scroll`).

## Follow-ups

- Switch Pixel Pitch to the shared versions of what was lifted from it (Countdown, clock hooks, settings rows, word
  filter, local time, notifyPlayers, invite codes) once its open branch lands.
- Blind spot and Specialist cards, streaks and the all-time table (v1.1 in the spec).
