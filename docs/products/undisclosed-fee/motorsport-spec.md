# Undisclosed Fee: Motorsport — spec

Draft, 5 December 2026. The third edition of Undisclosed Fee, after football and rugby, built the same way as rugby
(`apps/undisclosed-fee-rugby`): a thin app, api, brand and content folder on the shared game. Launch content is the
Formula One World Championship; the name leaves room for other series later.

## Decisions

| Topic | Decision | Source |
|---|---|---|
| Name | **Undisclosed Fee: Motorsport** (short name "UF Motorsport") | You |
| Answers | Drivers, team bosses, teams (constructors) and circuits | You |
| Era | The World Championship, 1950 to the end of the 2026 season | You |
| Content | Answer lists generated from published results, not typed by hand | You |
| Data source | Wikipedia's results tables and Wikidata, not Jolpica (see "Data") | You |
| Colour | Purple `#B388FF` ("purple sector", the fastest time), replacing motorsport's red | You |
| Conceit | Same £m fees, bands, panic buy and intern as football and rugby, with motorsport words | Proposed, as rugby |
| Accounts | Its own api, database, accounts and leagues | Proposed, as rugby |
| Coverage | Men's and women's drivers alike (the World Championship has had five women entrants) | Proposed |

Out of scope: hosting, domain, push, store listings and release builds (as rugby); live race-weekend questions; other
series.

## Name and identity

| | |
|---|---|
| Name | Undisclosed Fee: Motorsport |
| Slug | `undisclosed-fee-motorsport` |
| Bundle id | `uk.co.lewisdigital.undisclosedfeemotorsport` (free to change until a store record exists) |
| Web address | `motorsport.undisclosedfee.app` |
| Database | `undisclosed_fee_motorsport` |
| Ball | The chequered flag already in `SPORTS.motorsport` (`client/src/config/sport.ts`) |
| Accent | `#B388FF`. Ink text on it is 7.2:1. The current `#FF4B3E` is 1.6:1 against the theme's error red, so a panic buy and the main button would look alike. |

### Trademarks

"F1", "Formula 1", "FIA Formula One World Championship", the F1 logo and the teams' logos and liveries are registered
marks. The rules for this app:

- Never in the app name, subtitle, icon, screenshots or store keywords.
- Questions may name the championship, teams, drivers and circuits as facts ("won the Formula One World Championship").
- No logos, liveries, car photos or driver photos anywhere.
- The store description and the About screen say the app is unofficial and not connected with Formula One or the FIA.
- Have the store wording checked by someone qualified before submitting. This spec is not legal advice.

## Answers

Four kinds, each a role in the edition, so the database and rules need no change (an answer's kind is already any
string the edition defines):

| Role id | In a sentence | Plural | Pool (about) |
|---|---|---|---|
| `driver` | a driver | drivers | 780: every World Championship starter or entrant |
| `boss` | a team boss | team bosses | 80: a hand-kept list, since no complete table exists |
| `team` | a team | teams | 170: every constructor in the official results |
| `circuit` | a circuit | circuits | 77: every circuit that hosted a championship race |

Rules the content follows:

- **A team is a constructor as the results record it.** Toleman, Benetton, Renault and Alpine are four
  answers, though they were one team at Enstone. A question that wants a lineage says so in its notes and lists each name.
- **Team Lotus and Lotus F1** both answer to "Lotus": one entry, with the years in its notes.
- **Grands Prix only.** The Indianapolis 500 counted for the championship from 1950 to 1960; "won a Grand Prix" leaves
  those winners out. A question that includes them says "won a World Championship race".
- **Sprints are not races.** A sprint win is not a win and a sprint podium is not a podium.
- **Short names must not collide.** Story cards say "three of you said Hill". Damon, Graham and Phil Hill, the
  Schumachers, Verstappens, Villeneuves, Piquets, Rosbergs, Fittipaldis and Brabhams each get a one-word alias that tells
  them apart ("Damon", "Graham"), and circuits get their common name ("Monza", not "Autodromo Nazionale Monza").
- **A person and a team can share a name** (Bruce McLaren and McLaren, Frank Williams and Williams, Jack Brabham and
  Brabham, Alain Prost and Prost). The suggestions show each entry's kind, and picking the person for a team question
  is a "wrong job" miss, which is the joke working as intended.

## Topics

`champions`, `race-winners`, `teams`, `circuits`, `british`, `golden-era` (1950–79), `turbo-and-v10` (1980–2005),
`modern` (2006 on), `team-bosses`, `cult-heroes`.

## Words

All in `apps/undisclosed-fee/core/src/editions/motorsport.ts`, numbers from `editions/base.ts`. First drafts to change
freely:

- Tagline: "The daily motorsport quiz where cheap wins". Pitch: "{count} motorsport questions a day…", as rugby's.
- Cheapest band: "Test driver". Panic buy and intern keep their names.
- Misses: "Box, box. Wrong answer." / "Track limits. Deleted." / "That's {picked}. The brief said {wanted}." /
  "Big name. Wrong year." / "Out of fuel on the last lap." (time ran out).
- Story line: "So much for the cost cap."
- Push: "Lights out. Today's five are live." / "Chequered flag. Here's how your league finished the week."

## Changes to the shared game

Small, and each one keeps football and rugby the same:

1. **Role words.** `EditionRole` gets `singular` ("team boss"). How-to-play and the "wrong job" miss say "a team boss",
   not the role id. Football and rugby set it to their current words.
2. **No "player" in shared strings.** "Pick a player from the suggestions", "any player on file" and "Loading players…"
   become neutral ("Pick from the suggestions") or come from the edition.
3. **Default answer type.** The questions collection defaults `answerType` to the edition's first role, not `'player'`
   (motorsport has no player role, so today's default would fail validation).
4. **Kind in suggestions.** When an edition has more than two roles, each suggestion shows its kind ("McLaren · team").
5. **Short-name check.** `validateContent` reports two answers to one question with the same short name.
6. **Credit line.** The About screen can show the edition's data credit ("Facts from Wikipedia, CC BY-SA 4.0").
7. **One copy of the shell files** (recommended before a third edition): the api scripts, `vite.config.ts`,
   `vercel.ts`, `capacitor.config.ts` and `next.config.ts` are byte-identical in football and rugby. Move them into the
   shared packages, or give `create:app` an edition mode that writes them.

## Data

**Jolpica (Ergast's successor) is not usable as it stands.** Its data is licensed CC BY-NC-SA 4.0, and its terms make
the free API and dumps non-commercial; commercial use needs permission from its maintainers or its paid supporter
dumps (`TERMS.md` and `docs/database_dumps.md` in github.com/jolpica/jolpica-f1, read 5 December 2026). Decided 5 December 2026:
stay with Wikipedia for now. A commercial licence from Jolpica could replace the table parsers later.

**Instead:** Wikidata for identity (ids, names, aliases, nationality, Wikipedia sitelinks for fame), which is public
domain, and English Wikipedia's tables for the facts, which are CC BY-SA 4.0 and need a credit in the app. Pages:

- List of Formula One World Drivers' Champions; List of Formula One World Constructors' Champions
- List of Formula One Grand Prix winners; … by constructor; List of Formula One drivers (starts, wins, poles, podiums)
- List of Formula One constructors; List of Formula One circuits
- One page per season (1950–2026) for each race's winner, pole and podium
- Team principals: no complete table, so a hand-kept list checked against each team's article

### Generator

`apps/undisclosed-fee-motorsport/content/generator/`, in the same shape as football's and rugby's:

1. `fetch`: saves each page's wikitext with its revision id (polite, about one request every few seconds, a generic
   User-Agent with no personal details). Saved under `generator/.data/`, which git ignores.
2. `facts`: parses the tables into plain records (champions by year, race results by Grand Prix, constructor and
   circuit lists). A table that does not parse stops the run and names the page.
3. `questions`: each question is a small function over the facts ("drivers with a win for Williams"), so its answer
   list is complete and exact. It records the pages and revisions it used.
4. `shares`: how many players will think of each answer, estimated from fame (Wikipedia page views, else sitelinks),
   recency and wins. A formula with its numbers in one config, as the football pipeline does. Still estimates.
5. `write`: `data/{people,questions,matchdays}.json`, validated against the edition.

This is a small sport-specific script, not a second pipeline. When the question pipeline merges and splits into a
shared engine (after PRs 17 and 21), motorsport becomes its second pack and this generator's parsers move into it.

### First content

40 questions over 8 rotating matchdays (rugby has 25 over 5), every answer list generated. A mix like:

- Name a World Drivers' Champion
- Name a team that won the Constructors' Championship
- Name a circuit that has hosted the British Grand Prix
- Name a driver who won a Grand Prix for Williams
- Name a British driver who won a Grand Prix
- Name a driver who started 300 or more Grands Prix
- Name a team boss who won the Constructors' Championship
- Name a circuit on the 2026 calendar
- Name a driver who won a Grand Prix from pole at Monaco
- Name a team that scored a podium in the 1990s

Every question lists its sources and revisions. Anything resting on the hand-kept bosses list, or on a table that
changes during a season, goes on a "check before launch" list in the handover.

## Milestones

Worktree `.claude/worktrees/uf-motorsport`, branch `feat/uf-motorsport` from `feat/uf-editions` (or from `main` once
that merges). One commit each, nothing pushed.

1. **Shared changes 1–6**, with football and rugby unchanged: `pnpm review`, both apps' e2e, both apis' integration
   tests.
2. **Shell files (7)**, if agreed. Same checks.
3. **Edition**: `editions/motorsport.ts`, the purple accent, core tests over three editions.
4. **Generator and first content**: 40 questions, the pool, the check-before-launch list.
5. **App, api, brand, native**: as rugby. Migrate an empty database, integration tests, build, a smoke e2e, play a day
   on the mock.
6. **Docs and APK**: handover section, `playtest/undisclosed-fee-motorsport-playtest.apk`.

## Risks

- **Trademarks.** The likeliest reason for a store rejection. See the rules above.
- **Wikipedia tables change shape.** The parser fails loudly rather than guessing; fixing a parser is a small job.
- **Seasons move answers.** "300 starts" and "Grand Prix winners" change during a season. Pick questions whose answers
  are settled, or regenerate before each season.
- **Shares are guesses** until real players answer. The same is true of football and rugby.

## Still to decide

Nothing: purple and the shell-file cleanup were agreed on 5 December 2026.
