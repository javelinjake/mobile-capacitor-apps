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

The game is shared by its editions (football here, rugby in `apps/undisclosed-fee-rugby`, motorsport in `apps/undisclosed-fee-motorsport`; see "Editions" below).

| Part | Path |
|---|---|
| Rules (fees, timing, tables, story cards, calendar, content format) | `apps/undisclosed-fee/core/src` |
| Each edition's words, roles and topics; the numbers they share | `apps/undisclosed-fee/core/src/editions/{football,rugby,motorsport,base}.ts` |
| Seed content: 25 questions over 5 rotating matchdays, 718 people | `apps/undisclosed-fee/content` (`generator/build-seed.cjs` writes `data/`) |
| Api actions | `apps/undisclosed-fee/server/cms/actions` (`/quiz`, `/profile`, `/league`) |
| Timed notifications and the weekly result | `apps/undisclosed-fee/server/cms/quiz/cron.ts` (`/api/cron/quiz-tick`, every 5 minutes) |
| Event notifications | `apps/undisclosed-fee/server/cms/quiz/notify.ts` |
| Screens | `apps/undisclosed-fee/client/src/features/{quiz,leagues,reveal,profile}` |
| In-browser mock | `apps/undisclosed-fee/client/src/lib/game/mock` |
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

## Editions

Built on branch `feat/uf-editions` (5 December 2026). Nothing is pushed or deployed.

Undisclosed Fee is now two apps on one game. The screens are `@ld/undisclosed-fee-client`, the server is
`@ld/undisclosed-fee-server`, and `@ld/undisclosed-fee-core` holds the rules plus one file of words per edition. An
edition's folder is its identity, theme, content, database migrations and native projects. The rules for working this
way are under "Editions" in `AGENTS.md`; adding a third is "Add an edition" in `docs/new-app-playbook.md`.

| | Football | Rugby |
|---|---|---|
| Folder | `apps/undisclosed-fee` | `apps/undisclosed-fee-rugby` |
| Name | Undisclosed Fee | Undisclosed Fee: Rugby |
| Bundle id | `uk.co.lewisdigital.undisclosedfee` | `uk.co.lewisdigital.undisclosedfeerugby` (free to change until a store record exists) |
| Web address | `undisclosedfee.app` | `rugby.undisclosedfee.app` |
| Accent | yellow `#FFD600` | green `#3DDC84` |
| Database | `undisclosed_fee` | `undisclosed_fee_rugby` (separate accounts and leagues) |
| Answers are | a player or a manager | a player or a coach |

```bash
pnpm --filter @ld/app-undisclosed-fee-rugby dev                 # rugby on the mock
pnpm --filter @ld/api-undisclosed-fee-rugby cms:migrate && pnpm --filter @ld/api-undisclosed-fee-rugby cms:seed
pnpm --filter @ld/api-undisclosed-fee-rugby dev                 # :3001 too, so one edition's api at a time
pnpm --filter @ld/api-undisclosed-fee-rugby test:integration    # the same 138 tests football runs, on rugby's config and seed
```

What football gained or lost: nothing a player sees. Its screens, CSS, e2e journeys and integration tests are
unchanged; one migration turned `questions.topic` from an enum into text so a new topic needs no migration.

Rugby keeps the transfer conceit (fees in £m, the intern, deadline day) with its own labels and jokes, all in
`core/src/editions/rugby.ts`. **Read that file before launch**: the wording is a first draft.

Not done for rugby: hosting, the domain, push, store listings and release builds. Its questions go through the
question pipeline and Studio like football's (see "Question pipeline and Studio" below).

### Rugby content: check before launch

Rugby union, men's sides, 1987 onwards: 25 questions over 5 rotating matchdays and 677 people, in
`apps/undisclosed-fee-rugby/content` (`generator/build-seed.cjs` writes `data/`). Every answer list was compared with
the Wikipedia page named in the question's `sources` on 5 December 2026. One source each, so before launch:

- **Tables that move every season.** Premiership top tens (points, tries, appearances), European Cup top tens (points,
  tries of 27 or more, title-winning coaches), Six Nations top-ten points and player of the championship, Scotland's
  ten most capped, Wales and England on 100 caps, England on 20 tries. Each question's notes give the table as read.
- **Six Nations points.** Check whether the table counts Five Nations points (it matters for Neil Jenkins and anyone
  who played before 2000) and that the prompt says the same thing.
- **Lions tour captains.** Conor Murray (named 2021 tour captain while Alun Wyn Jones was injured) is not on the source
  page and rests on memory. Gareth Thomas (2005, after O'Driscoll's injury) is on it.
- **World Cup finals.** The 2003 scorers came from the article's prose, not its score box.
- **Shares and fame are estimates** by the author, not measured: they set the fees and the order of suggestions.
- **Names.** The pool holds one person per name. Where two players share one (Jonathan Davies, Richard Hill, Adam
  Jones) only the one a question needs is in it, as the generator's opening comment says. A question that needs the
  other must first tell them apart.

### Motorsport

Built on branch `feat/uf-motorsport` (5 December 2026) to the spec in `motorsport-spec.md`. Nothing is pushed or deployed.

| | Motorsport |
|---|---|
| Folder | `apps/undisclosed-fee-motorsport` |
| Name | Undisclosed Fee: Motorsport ("UF Motorsport") |
| Bundle id | `uk.co.lewisdigital.undisclosedfeemotorsport` (free to change until a store record exists) |
| Web address | `motorsport.undisclosedfee.app` |
| Accent | purple `#B388FF` |
| Database | `undisclosed_fee_motorsport` |
| Answers are | a driver, a team boss, a team or a circuit |

```bash
pnpm --filter @ld/app-undisclosed-fee-motorsport dev
pnpm --filter @ld/api-undisclosed-fee-motorsport cms:migrate && pnpm --filter @ld/api-undisclosed-fee-motorsport cms:seed
pnpm --filter @ld/api-undisclosed-fee-motorsport test:integration
```

Shared changes it brought, each keeping football and rugby as they were: role words (`singular`, "a team boss"),
neutral "pick from the suggestions" wording, the questions collection defaulting `answerType` to the edition's first
role, the answer's kind beside each suggestion when an edition has more than two, a short-name clash check in
`validateContent`, a data credit on the About screen, teams and circuits said whole in story cards (`sayWhole`), and
surnames with their particles ("de Klerk", "van der Merwe", which rugby's story cards used to cut to "Klerk").

Not done: the spec's seventh shared change, one copy of the shell files (`vite.config.ts`, `vercel.ts`,
`capacitor.config.ts`, `next.config.ts`, the api scripts). They are byte-identical to the template's and every other
app's, so moving them for Undisclosed Fee alone would make it the odd one out; it belongs in `create:app` for all
apps.

### Motorsport content: how it is made

`apps/undisclosed-fee-motorsport/content/generator`, run in order (the first two need the network):

```bash
pnpm --filter @ld/undisclosed-fee-motorsport-content fetch:pages   # Wikipedia pages into generator/.data (git-ignored)
pnpm --filter @ld/undisclosed-fee-motorsport-content facts         # parse the tables into generator/facts.json
pnpm --filter @ld/undisclosed-fee-motorsport-content fame          # Wikidata language counts into generator/fame.json
pnpm --filter @ld/undisclosed-fee-motorsport-content build:seed    # data/*.json, offline
```

`facts.json` and `fame.json` are committed with each page's revision id, so the seed rebuilds offline and a fresh
fetch shows as a diff. Each question is a function over the facts in `generator/questions.ts`; shares come from fame
(Wikipedia language editions, from Wikidata) through the curve in `generator/shares.ts`. Wikipedia text is
CC BY-SA 4.0, credited on the About screen. Jolpica was not used: its data is non-commercial. The generator reads
Wikipedia's tables with `@ld/ingest`'s shared Wikipedia reader, the same one football's pipeline uses.

The generator stays its own set of commands. Its output (`data/*.json`) is what motorsport's pipeline plug-in loads,
so review, scheduling and export happen in `pnpm studio motorsport` like any other sport. Rebuilding the seed does not
overwrite a question already in the pipeline database: change it in Studio, or start the database afresh.

### Motorsport content: check before launch

40 questions over 8 rotating matchdays and 1,162 answers (885 drivers, 154 teams, 78 circuits, 45 team bosses), from
1,138 Grands Prix to the end of 2025 plus the 22 run so far in 2026 (the 1950–1960 Indianapolis 500 rounds are left
out of every count). Spot checks: 1,138 Grands Prix to 2025 and 77 Drivers' titles match the record books; Hamilton's
seven team-mates, Red Bull's five winners and the three British Grand Prix venues are right.

- **The 2026 season is not over.** The pages were read on 5 December 2026, before the Abu Dhabi Grand Prix (6
  December): its result is not in, and "drivers who raced in 2026", "a team on the 2026 grid", "300 starts" and the
  win counts can still move. Run all four steps after the race, and again before each season.
- **Team bosses are hand-kept** in `generator/bosses.ts` (tenures as team principal or the owner who ran the team).
  The two boss questions rest on it; check each tenure against the person's and the team's article. Disputed calls:
  Enzo Ferrari and Marco Piccinini both count for Ferrari's 1982 and 1983 titles; Claire Williams runs Williams
  2013–2020; Briatore Alpine from 2025.
- **Counts from list pages** (poles, starts, podiums) are as the drivers and constructors lists give them. They count
  Indianapolis 500 entries for 1950–1960, which is why the two "podium but never won" questions leave out anyone whose
  career ended by 1960.
- **Nationality** is the drivers list's column: a driver who changed licence is under the last one.
- **Teams are named as the results name them.** Toleman, Benetton, Renault and Alpine are four teams; Team Lotus and
  Lotus F1 are one "Lotus" (so is Lotus Racing, 2010–2011, which entered under the same name); BRM's two articles are
  one team. Check `generator/pool.ts` (`TEAM_NAMES`) if a renamed team looks wrong.
- **Short names.** Where two answers to a question would be said the same way, the better known (by language editions)
  keeps the surname and the other is said by first name. Look at the people with first-name aliases in
  `data/people.json` and swap any that read wrongly.
- **Shares are estimates** from fame, not from players.

## Question pipeline and Studio

Built on branch `feat/uf-sports` (6 December 2026), which also holds the pipeline and Studio branches and the editions.

One pipeline (`apps/undisclosed-fee/pipeline`) and one Studio (`apps/undisclosed-fee/studio`) serve every sport. Each
sport is a plug-in (`SportPack`): football's is `pipeline/src/packs/football` (Wikidata, API-Football, Wikipedia,
curated lists and templates); rugby's, motorsport's and any new sport's is `content/pipeline/pack.ts`, which loads the
content package's questions with `bundlePack`. The pipeline READMEs say how to run them.

```bash
pnpm pipeline rugby run            # load rugby's questions into its pipeline database
pnpm studio rugby                  # review, schedule, export
pnpm --filter @ld/api-undisclosed-fee-rugby cms:import <the export folder Studio names>
```

- **Each sport has its own pipeline database**: football's in `apps/undisclosed-fee/pipeline/.data/`, another sport's
  in `apps/undisclosed-fee-<sport>/content/.data/`. None is committed. The football database built so far is still in
  the old `uf-question-pipeline` worktree; copy its `.data` folder here to carry on with it (`PIPELINE_DATA_DIR` can
  also point at it).
- **A new migration** (`fee-003`) lets a matchday hold any number of questions and a question be `hard`. It applied
  cleanly to a copy of the football database, and football's export from that copy was byte-identical before and
  after the plug-in change.
- **Exports drop aliases that differ only by accents**, as football's always has (the game folds accents when
  matching). Rugby's export lost 26 such aliases; the answers are still found.
- **Seed questions show gate notes in Studio** (such as fewer than 10 answers). They are information: the questions
  are approved, as the content author wrote them.

### New sports

`pnpm create:edition --sport <id> --accent <#rrggbb> --write` makes a new sport from rugby's edition, registers it
everywhere, and leaves it playable on placeholder questions. What to fill in is "Add an edition" in
`docs/new-app-playbook.md`. A tooling test (`tooling/editions/lib/drift.spec.ts`) keeps every edition's shared files
identical to rugby's with the sport's names, so a fix to one goes into all of them.
