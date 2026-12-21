# Undisclosed Fee question pipeline

Builds quiz content for any sport: loads facts, matches them across sources, writes candidate questions, estimates
what share of players will give each answer, schedules matchdays and exports the files the game imports. The shared
parts (adapters, reconciling, merging, fame) are in `@ld/ingest`. The engine here knows no sport: each sport is a
plug-in (`SportPack`, `src/pack.ts`) that brings its edition, sources, templates, lists, numbers and words.

```bash
pnpm pipeline <sport> help         # football, rugby, motorsport, ...
pnpm studio <sport>
```

Reviewing is done in **Studio** (`apps/undisclosed-fee/studio`), a screen in the browser on this computer.

## Sports

| Sport | Plug-in | Its questions come from | Its database |
| --- | --- | --- | --- |
| football | `src/packs/football` | Wikidata, API-Football, Wikipedia, curated lists, through templates | `pipeline/.data/` |
| rugby, motorsport, and any sport `pnpm create:edition` makes | `apps/undisclosed-fee-<sport>/content/pipeline/pack.ts` | the content package's `data/*.json` (hand-written, or motorsport's generator), loaded by `bundlePack` | `apps/undisclosed-fee-<sport>/content/.data/` |

A `bundlePack` sport's questions come in approved, as an editor's, with their shares pinned; a question already in the
database is left as it is, so a change made in Studio survives a rerun. From there review, scheduling and export are
football's. To give a sport its own fact sources and templates, follow football's plug-in. Sport-specific code goes in
the plug-in, never in the engine.

The football commands below can also be run as `pnpm --filter @ld/undisclosed-fee-pipeline pipeline <command>`.

The terminal `review` command still works, and both use the same functions in `src/review/`. Studio and the commands
cannot hold the local database at once: whichever opens it second says so and stops.

## From nothing to content

```bash
pnpm pipeline football run --scope england
pnpm studio football
pnpm --filter @ld/api-undisclosed-fee cms:import <the export folder Studio names>
```

Another sport is the same with its name; its `run` loads the content package's questions.

In Studio: decide the duplicates, review the flagged questions, check the lists, fill the matchdays, then Export. Without
Studio the same is `review --matches`, `reconcile`, `review`, `schedule --days 30` and `export`.

`run` is ingest, reconcile, merge, lists, fame, generate, score, shares, verify and check. Each step is also a command.
All are safe to repeat; an interrupted ingest carries on from its last saved page.

Football's scopes are in `src/packs/football/scopes/`: `england`, `europe`, `leagues`, `world-cups`, `euros` and `trial`. `leagues` is the wide one:
England down to the National League, the top divisions of twelve other countries, well-known former top-flight clubs
and 77 national teams. It takes many hours without `PIPELINE_CONTACT`. Load more than one by running `run`
for each. `trial` writes a report on twenty questions to `out/trial.md` and keeps nothing.

## Settings

| Variable | What it does |
| --- | --- |
| `PIPELINE_DATA_DIR` | Another local database folder, such as a copy for trying things. Unset, the sport's `.data/` (the database is `.data/db`). |
| `PIPELINE_DATABASE_URL` | A Postgres to use (the tables go in a `pipeline` schema). Unset, a local database in `.data/` is used, with no server. Never point it at the game's production database. |
| `PIPELINE_CONTACT` | An email or web address sent to Wikimedia in the User-Agent. Without one the pipeline makes about eight requests a minute, so a full load takes hours; with one, about sixty. |
| `PIPELINE_PAGEVIEWS_LIMIT` | Page view lookups a run (default 300, the most prominent first). |
| `PIPELINE_AI_PROVIDER` | `anthropic` to let a model rate relevance and look for missing answers (`ANTHROPIC_API_KEY` needed; `PIPELINE_AI_MODEL` to change the model). Unset, or `--no-ai`, no model is called. |
| `API_FOOTBALL_KEY` | For the `apiFootball` source, which is also switched off in `pipeline.config.ts`. `API_FOOTBALL_URL` overrides its address. |
| `API_FOOTBALL_MAX_PAGE` | The last page of a list the plan allows: `3` on the free plan, which also only allows seasons 2022 to 2024. |
| `API_FOOTBALL_KEEP`, `API_FOOTBALL_MAX_REQUESTS` | Requests to keep back from the day's allowance (default 10), and a cap for one run. It also keeps under ten a minute. |

Every number (gate rules, share formula, fame scaling, matchday rules) is in `pipeline.config.ts`.

## Sources

| Source | Gives | State |
| --- | --- | --- |
| `wikidata` | players, managers, clubs, grounds, countries, facts; can confirm a fact | on |
| `wikipedia` | English Wikipedia: player infoboxes, manager lists, international player lists, tournament squads and grounds. Its names, birth dates and careers win | on. `run` reads the infoboxes after the load (`--limit n` caps how many); `load wikipedia` and `load wikipedia-pages` run it alone, and Studio's Read Wikipedia reads the next 200 |
| `seed` | the people already in the game, keeping their ids and fame | on |
| `lists` | hand-kept lists in `src/sources/lists/data/` | on |
| `pageviews` | fame from Wikipedia traffic | on |
| `sitelinks` | fame from how many Wikipedias cover something; free, used until page views are fetched | on |
| `apiFootball` | a second fact source: squads by season with appearances and birth dates, current coaching staff | **off**. Tried on the free plan on 2026-12-04 (one Man Utd season) |

To add one, copy `src/sources/_template/`, add it to the config and pass the contract test. No step changes.

### Wikipedia

```bash
pnpm pipeline football load wikipedia-pages [--fresh]
pnpm pipeline football load wikipedia [--limit 5000] [--fresh]
```

Run both after a scope has loaded, then the question steps. Both use MediaWiki's own interface at Wikimedia's pace, and
carry on from their last saved page if stopped. Reading everyone's infobox is about 1,050 requests or more: hours
without `PIPELINE_CONTACT`, much less with it.

`load wikipedia-pages` reads, for what is already held:

- manager lists of loaded or well-known clubs, and of countries (**new relation `managed_country`**);
- lists of each country's internationals, with caps, goals, the day the page was saved, and the fewest caps the page
  promises to list everyone from (`capsList.min` on the country). Questions about totals are only built from a list
  that promises enough: "50 or more caps" needs everyone from 50 down listed, goals questions need everyone;
- World Cup, European Championship and Copa América (1987 on) squads (**new kind `squad`, relation `in_squad`**);
- awards, finals and hosts (**new kind `honour`, relation `honoured`**), each of which becomes one question;
- each ground's capacity and opening year, and the ground each club's page names.

Anyone a list names that nobody holds is looked up on Wikidata, then their infobox is read. A table whose columns are
not recognised is left alone and the page is named in the log, so some clubs' lists are not read.

The honours are listed in `src/sources/wikipedia/honours.ts`: the Ballon d'Or, European Golden Shoe, Golden Boy, the
Golden Boots, England's player of the year awards, the European Cup, UEFA Cup, FA Cup and League Cup winners and
finalists, champions of England, European Cup winning managers, final venues, and World Cup and European Championship
hosts. Each is one table on one page, so reading the pages again picks up a new winner. An honour with a row nobody
could be found for asks no question, and the log names the row. Where a hand-kept list asks the same thing, the
honour's question is built until someone checks that list; after that no new one is. Questions already built are kept,
so reject one of the pair.

`load wikipedia` reads the infobox of each held person, most prominent first: clubs, national sides, managerial career
and birth date. A row counts only when it links to exactly one article that is a held club or country. Managerial rows
marked `(assistant)`, `(coach)` or a youth side are left out; `(caretaker)` and `(interim)` are kept and marked.

**It wins.** `wikipedia` has `trust: 4` and `settles: true` in `pipeline.config.ts`: a person is called what their
article is titled (without the words in brackets), its birth date replaces another's, and where sources disagree about
a spell its years and figures are taken, with no `source-conflict` flag. A name set by hand still beats it. The game's
own people keep their ids; an export gives them the held name and keeps the old one as an alias. To go back, lower the
trust and remove `settles`.

It is community edited. Every fact keeps the address of the exact revision it was read from, and the text is
CC BY-SA 4.0: the game must credit Wikipedia wherever it shows these facts.

### Who gets no playing spell

The scope's clubs and national teams are men's sides. Wikidata gives no playing spell at them to:

- people whose occupations have nothing to do with football (a singer who once had a trial);
- women (recorded as female, P21). A woman's spell at a men's club is nearly always the club's women's side recorded
  against the club.

They can still be managers. A load applies these rules as it goes. For people loaded before a rule existed:

```bash
pnpm pipeline football exclusions
```

It asks Wikidata about everyone with a playing spell (about 145 queries, 20 minutes without `PIPELINE_CONTACT`), removes
the spells the rules leave out and rebuilds the facts. Run the question steps afterwards. Back up `.data/db` first.

## Lists need checking

The lists were drafted by an AI from memory. Until a list has a `checkedOn` date its question is flagged
`unchecked-list` and its answers count as unverified. Each file has a `precheck`: a comparison with its `sourceUrl`,
done by an AI on 2026-12-04, listing any differences. It is a guide, not the check.

Check them in Studio's Lists screen: it shows the source and the pre-check beside the members, lets you fix them, and
marks the list checked. A list with a name that matches no one, or more than one, is held back; pick who is meant there
(it sets `detail.article`, the English Wikipedia title), or add someone missing from Wikidata under People.

## What the game cannot take yet

Questions answered by clubs, countries or grounds are built and reviewed but not exported.
