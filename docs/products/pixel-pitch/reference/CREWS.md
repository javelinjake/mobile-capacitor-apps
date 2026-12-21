# Pixel Pitch: crews handover

Summary: Crews, the Super Computer Clash and the Crew Clash: what was built, milestone by milestone.

Crews, the Super Computer Clash and the Crew Clash, built on branch `feat/pixel-pitch-crews`, one commit per milestone
(M1 to M6), nothing pushed. The plan and the scope it came from are the "Online team mode" docs.

## Run it

```bash
pnpm --filter @ld/app-pixel-pitch dev                     # the app with the mock api: crews, both clashes, offline
pnpm db:dev && pnpm --filter @ld/api-pixel-pitch test:integration   # the api against Postgres
pnpm --filter @ld/app-pixel-pitch test:e2e                # Playwright, the crew tests are in tests/e2e/crews.spec.ts
pnpm --filter @ld/pixel-pitch-core crew-pacing            # crews built from real club trajectories, weeks played
```

The offline playtest APK (`AGENTS.md`, "Test APKs") plays everything with no server: computer crew-mates, a house
crew for the Clash every week, and seeded wall messages. Settings has the playtest tools below.

## What is built

- **Crews (M1).** Up to 20 clubs from League 3 up (`crews.unlockTier` 3, about day 5 for a typical player; it was
  League 2, about day 9 to 10, past the first week). Open, by request or invite only; an invite code joins any crew.
  "Find me a crew" picks the open crew nearest the player's line-up, or starts one. Leader, two officers, members;
  the lead passes on when a leader leaves. One change of crew a week. Crew data is a `groupCollection` (see
  `docs/backend.md`): members read it, only actions write it.
- **Line-up snapshots and the crew clock (M2).** Every save that changes the fielded side records a snapshot with the
  server's time, so a kick-off is played with the side as it stood then. Crew games run on UK time, summer time
  included (`core/src/local-time.ts`); crew weeks start Monday 00:00.
- **The Super Computer Clash (M3).** One game a week for the whole crew, Saturday 19:00. Members who joined before
  Friday and whose line-up reaches the Mark's entry rating play; goals, wins and one arcade go each add up against
  the target. Beating it moves the crew up a Mark and pays each player a chest.
- **Alerts (M4).** Local alerts at set times for both clashes, with their own switches. Server push for what another
  player does to your crew (asked to join, let in, promoted, removed, handed the lead) and, in M5, a Clash opponent
  changing line-up after the reveal. Push is dormant until set up (below).
- **The Crew Clash (M5).** Crew v crew, Monday to Saturday: each day every member plays a duel against a member of
  similar line-up, revealed at 18:00 and played at 20:00 from the line-ups then. Wednesday and Saturday are arcade
  days. Full time Sunday 20:00, a chest for each member who played a duel. Pairing ladder: a close crew, a wider
  match, a ghost (another crew's line-ups that week), a house crew made to match.
- **Ready for players (M6).** Moderation, fairness, load, telemetry, playtest tools and the balance pass below.

Actions (all `defineAction`): `/crew/status`, `create`, `find`, `preview`, `join`, `find-me`, `ask`, `withdraw`,
`answer`, `leave`, `remove`, `promote`, `edit`, `shout`, `report`; `/crew/super` with `start`, `finish`, `claim`;
`/crew/clash` with `start`, `finish`, `claim`. Collections: `crews`, `crew-members`, `lineup-snapshots`,
`super-games`, `clashes`, `crew-shouts` (group data), `crew-reports` (owned by the reporter).

## Moderation and fairness

- **Word filter** (`core/src/word-filter.ts`) on crew names, mottos and new club names, checked by the server (the
  app shows its message). Whole words and their endings, so Scunthorpe, Arsenal and Penistone pass; digits for
  letters, stretched and spaced-out letters are seen through; a few slurs are caught inside words. The lists are
  ROT13 so the source reads clean: to add a word, ROT13 it and add it to `WORDS`. Clubs named before M6 were not
  checked; a report reaches them.
- **Reports** go to `crew-reports` in the Payload admin, never to the crew: the crew's name, the member's club name
  as it was, the reason and an optional note. Set `status` to `dealt-with` or `no-action`. To act, edit the crew's
  `name` / `motto` (and `nameKey`) in the admin, or remove the member from the crew in `crew-members` (set `leftAt`).
  There is no ban tool yet.
- **No chat.** The crew wall takes only the config's set messages (`crews.shouts`), one per member every
  `shoutGapMinutes`, newest `wallSize` kept.
- **Fairness:** one crew per account (joining needs no active membership, with the joiner's club row locked, also
  when an officer accepts their request; `crew-members.activeOwner` is unique, so the database refuses a second active
  crew whatever an action gets wrong); a club must be `minClubHours` old to join or make a crew, counted from the
  server's founding time (older clubs have none and may); joining, making, asking and leaving are limited to 12 an
  hour, on top of one change of crew a week; the Super Computer's Friday lock; the opponent's line-up never leaves the
  server before 18:00; arcade scores are the server's replay of the taps.
- **One go is one go** (`core/src/crew-goes.ts`). A crew arcade go is recorded the moment it starts, so quitting and
  starting again is not a second try. A go cut off by a crash plays on with the same ticket, but a play that ends more
  than `goStartSeconds` (60) beyond its own length after the go began is held as `late` and counts 0, so nobody can
  watch the pattern, quit and replay it. A finished go also gets the daily challenge's bot check (`judgeEntry`). A held
  go counts 0 unless an admin removes `held` from it in the admin: `super-games.arcade[account id]` or
  `clashes.goes[weekday][membership id]`, before the week settles.
- **No removing a likely loser.** A member removed from a crew cannot join or ask to join that crew again until
  Monday (any other crew at once), and a duel whose player left after the day's draw is a walkover (`walkoverGoals`)
  to the other side; a duel whose two players both left is not played.
- **Results nobody can work out early.** Duels, the Super Computer's games and house crews are seeded with a secret
  for each week (`crewSalt`, an HMAC of `PAYLOAD_SECRET`, never stored or sent), last in the seed, so the app cannot
  play tonight's duel out against the revealed line-up to pick a winner. Changing `PAYLOAD_SECRET` changes the seeds of
  games not yet played; played ones are stored.

## Decisions and divergences from the plan

- **No live moment in crew games.** Both clashes settle from the line-ups at kick-off. A live moment would let one
  player change a result both crews (or the whole crew) share; it needs a rule first, such as one moment per side
  that can only add a goal for that side.
- **The Super Computer settles `settleMinutes` (10) after its kick-off**, so a go begun before kick-off can finish and
  count; in one go, the first time anyone looks after that or at the daily job, not as a live game.
- **No pairing into an empty week.** A crew is paired only while a duel day is still to kick off (`canPairClash`): one
  that reaches the minimum after Saturday's kick-off starts the next Monday. A crew under the minimum never takes the
  pairing lock.
- **Results are decided on the exact scores**; the page rounds them, to two places where one would show a lead as
  level.
- **A crew with no Clash gets no extra Super Computer attempt.** The `super` pairing step only happens with house
  crews switched off, which the default config never does.
- **The mock keeps no line-up history:** offline, the player's line-up at the moment a day is drawn or played counts.
- **Club age, not account age.** A guest who signs up later keeps their club's age, so the rule counts from when the
  club was founded.

## Provisional values (config, `core/src/config-crews.ts`)

All of `crews` is a first guess. The crew pacing run (`crew-pacing`) last said, at 100 crews over 10 weeks: pairing
95% close, 1% ghost, 3% too small; two in three crews beat Mk I in their first week, crews climb about a Mark a week
and meet a wall around Mk VII to VIII (20% beat it by week 10, line-ups near 135). With crews from League 3, Mk I's
entry rating is 90 (95 left one member in five out in week one; 90 lets nine in ten play, and seven in ten crews beat
it). Clash weeks between real crews end a
median 1.2 points apart on duels, so the arcade bonus was cut from 2 to **0.5** a day: it now changes about one week's
result in four. Chests (`crews.chests`) are untried against the economy. `minClubHours` 24, `wallSize` 30,
`shoutGapMinutes` 5, `minMembers` 3 (5 once crews are many).

## Load

- **Pairing 10,000 crews** takes about 0.6 s including writing every record (batched inserts, a named lock against
  two pairings at once). `core/tests/pairing-load.spec.ts` checks it gives exactly the old every-crew answer.
- **The daily job** (`/api/cron/cleanup`, 03:23 UTC) pairs the week and settles Clash weeks past full time, oldest
  first, within a 35-second budget, then Super Computer weeks nobody has looked at since their result was due, within
  10 seconds; the rest settle on the next look or the next run. A crew page settles its own week on the first look
  anyway. Line-up snapshots older than three weeks go, except each player's one in force at the cutoff, so a week
  settled late still plays the line-ups that were on the pitch.
- **A sync adds no read** for the crew games: the club keeps its line-up's key, so a save reads a snapshot only once,
  for a club from before M6.
- **The crew page is the heavy read:** the Clash view loads both crews' members, clubs and line-up history (about 25
  queries, a few thousand snapshot rows at most). Fine at launch; cache it if crew pages get slow.

## Telemetry (PostHog, with consent, no names)

`crew_joined`, `crew_left`, `clash_reveal_opened`, `clash_reply_changed` (a line-up saved between the reveal and
kick-off), `clash_duel_played`, `clash_go_finished`, `super_entry_reached`, `super_go_finished`,
`crew_chest_opened`, `crew_shout_posted`, `crew_reported`. Each day's and week's event is counted once per phone.

## Playtest tools (Settings, playtest build)

Skip to the Super Computer result (Saturday 19:10), the Clash line-ups (18:00), the Clash kick-off (20:00) and Clash
full time; stronger or weaker crew-mates (±5 line-up); a bigger or smaller crew (±3 computer crew-mates). The usual
time skips move the crew clock too.

## Getting there: the first session

Crews and the online games are introduced from the first minutes, not found by chance: the onboarding screen says the
goal (League 5 to the top), the Club page has a "Your road" card (League 5 to League 1, crews marked at League 3) until
crews open, and the locked crew card says how many promotions away they are. A guest is asked to save the club when
crews open (and after two days), with the welcome gift for doing it (`onboarding.accountBonus`, 100 gems and a Star
pack, PLACEHOLDER), paid once per club by `/game/account-bonus/claim`, never to a guest.

## Before release

1. Run the migrations: `crews`, `lineup_snapshots`, `super_computer`, `crew_clash`, `crews_ready`, `crews_fixes`.
2. `CRON_SECRET` on Vercel, so the daily job runs. Check the function time limit is at least 60 s.
3. Push: a Firebase project with an APNs key, its files in `apps/pixel-pitch/app/firebase/<env>/`,
   `capabilities.push: true` in `app.meta.ts`, `@capacitor-firebase/messaging` in the app's `package.json`, and
   `FIREBASE_SERVICE_ACCOUNT_JSON` on Vercel (never committed). See `docs/native-release.md`.
4. Someone to read `crew-reports` in the admin.
5. A playtest week on the APK, and a week on a dev api with two real crews: neither has been done yet.
