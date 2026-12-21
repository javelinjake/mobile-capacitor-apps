# Open football datasets and getting more out of Wikipedia/Wikidata (as of 4 December 2026)

Notes on method. Figures marked "measured 2026-12-04" were obtained by the researcher directly from the live Wikidata Query Service, the English Wikipedia API, the DBpedia SPARQL endpoint, the GitHub API and the Kaggle API on that date. They are point-in-time counts, not published statistics. Some Wikidata counts timed out and are listed under Gaps. Nothing here is legal advice.

## 1. Wikipedia as a source beyond Wikidata: infobox completeness and bulk extraction routes

### Takeaway
English Wikipedia's "Infobox football biography" is materially more complete than Wikidata for managerial careers and appearances: about 216,000 articles carry it, about 43,000 of them have a managerial-career block, and the test cases that Wikidata misses (Atkinson, Sexton at Manchester United) are present with years. The cleanest bulk routes are the free Wikimedia Enterprise "Structured Contents" snapshot (parsed infoboxes, also on Hugging Face/Kaggle) or the wikitext dump parsed locally; DBpedia is stale and drops end years.

### Cited Findings

Infobox coverage and structure
- The template documentation states: "This template is used on approximately 220,000 pages." Parameters are numbered series: `years1`–`years52`, `clubs1`–`clubs52`, `caps1`–`caps52`, `goals1`–`goals52` (league appearances and goals only); `national_years1`–`10`, `national_team1`–`10`, `national_caps1`–`10`, `national_goals1`–`10`; `manager_years1`–`80`, `manager_clubs1`–`80`; `youth_years`/`youth_clubs` 1–12; plus `club_update` and `national_team_update` timestamps saying when the stats were correct — [Template:Infobox football biography](https://en.wikipedia.org/wiki/Template:Infobox_football_biography)
- Measured 2026-12-04 with CirrusSearch: `hastemplate:"Infobox football biography"` = 216,186 articles; with `insource:"clubs1"` = 213,437; with `insource:"caps1"` = 208,194; with `insource:"manager_clubs1"` = 43,345. (`insource` matches the parameter name, so a present-but-empty parameter is counted; treat as upper bounds.) — [English Wikipedia search API](https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=hastemplate%3A%22Infobox+football+biography%22+insource%3A%22manager_clubs1%22&srinfo=totalhits&srlimit=1&format=json)
- Ron Atkinson's infobox lists 11 managerial spells with years, including `manager_years4 = 1981–1986 | manager_clubs4 = Manchester United`. Dave Sexton's lists 7, including `1977–1981 Manchester United` (measured 2026-12-04) — [Ron Atkinson wikitext](https://en.wikipedia.org/w/index.php?title=Ron_Atkinson&action=raw), [Dave Sexton wikitext](https://en.wikipedia.org/w/index.php?title=Dave_Sexton&action=raw)
- On Wikidata the same people have almost nothing on management: Atkinson has only an undated "coach of sports team" (P6087) = Aston Villa; Sexton only an undated P6087 = Chelsea; Tommy Docherty only an undated P6087 = Wolverhampton Wanderers. Their playing spells (P54) are present with year-precision dates (measured 2026-12-04) — [Wikidata Query Service](https://query.wikidata.org/)
- Wikidata holds 393,557 items with occupation association football player (P106 = Q937857), versus about 216,000 English Wikipedia infoboxes; so Wikidata is wider (other-language players) but shallower per person (measured 2026-12-04) — [Wikidata Query Service](https://query.wikidata.org/)

Club list pages and squad pages
- "List of Manchester United F.C. managers" is a sortable wikitable with one row per manager and exact dates via `{{dts}}` (for example Ferguson `{{dts|1986|11|6}}` to `{{dts|2013|05|19}}`), a `{{WDL}}` record and honours; the Atkinson row is present (measured 2026-12-04) — [List of Manchester United F.C. managers wikitext](https://en.wikipedia.org/w/index.php?title=List_of_Manchester_United_F.C._managers&action=raw)
- Title search finds 154 pages matching "List of … F.C. … managers" and 235 matching "List of … F.C. … players"; Category:Lists of association football managers by club has 45 pages and 22 subcategories (measured 2026-12-04) — [English Wikipedia API](https://en.wikipedia.org/w/api.php?action=query&prop=categoryinfo&titles=Category:Lists_of_association_football_managers_by_club&format=json)
- Tournament squad pages use a regular template. Example from "1966 FIFA World Cup squads": `{{nat fs player|no=1|pos=GK|name=[[Gordon Banks]]|age={{Birth date and age2|df=yes|1966|7|11|1937|12|30}}|caps=27|club=[[Leicester City F.C.|Leicester City]]|clubnat=England}}` — shirt number, position, linked player, birth date, caps at tournament, linked club and club country in one call (measured 2026-12-04) — [1966 FIFA World Cup squads wikitext](https://en.wikipedia.org/w/index.php?title=1966_FIFA_World_Cup_squads&action=raw)
- Category:FIFA World Cup squads has 23 pages and Category:UEFA European Championship squads has 17 pages, i.e. one page per tournament for every edition (measured 2026-12-04). "UEFA Euro 1960 squads" redirects to "1960 European Nations' Cup squads" — [English Wikipedia API](https://en.wikipedia.org/w/api.php?action=query&prop=categoryinfo&titles=Category:FIFA_World_Cup_squads%7CCategory:UEFA_European_Championship_squads&format=json)

Wikimedia Enterprise (pricing, free tier, Structured Contents)
- Free account: "50,000 On-demand requests a month"; "Monthly: 30 snapshots and 1,500 chunks a month"; Realtime "Not included". Paid: "Custom: Built to your needs", price not published ("Paid egress pricing is bespoke and is not published") — [Wikimedia Enterprise pricing](https://enterprise.wikimedia.com/pricing/)
- Structured Contents returns "Parsed infoboxes, as trees of named fields", sections, and tables "as header and data rows". It is beta: "Beta means the endpoints are experimental and not covered by an SLA, and fields can change as the parsers improve." Languages listed: English, Spanish, Portuguese, French, German, Italian, Indonesian, Dutch, Welsh. Available on-demand and as whole-project snapshots — [Wikimedia Enterprise Structured Contents docs](https://enterprise.wikimedia.com/docs/structured-contents/)
- The same data is published free as `wikimedia/structured-wikipedia` on Hugging Face (and on Kaggle): English 7,597,149 rows and French 2,871,732 rows, 44.42 GiB Parquet, extracted 13 May 2026, licence CC BY-SA 4.0, with an `infoboxes` column stored as JSON strings. Stated caveats: beta; a small percentage of duplicated, deleted or missed articles. Attribution guidance on the card: credit Wikipedia, include article title and URL, state CC BY-SA 4.0, disclose modifications — [Hugging Face: wikimedia/structured-wikipedia](https://huggingface.co/datasets/wikimedia/structured-wikipedia)

MediaWiki API limits
- Wikimedia's Robot policy (last edited 16 March 2026): identify the client in User-Agent; "Consider if dumps are more efficient than live requests"; Action API unauthenticated = concurrency 1 and under 5 requests/second, authenticated = concurrency 3 and 10 requests/second; REST API unauthenticated = concurrency 3 and under 5 requests/second; honour 429 Retry-After; high-volume commercial users are pointed to Wikimedia Enterprise as the "preferred choice" — [Wikitech: Robot policy](https://wikitech.wikimedia.org/wiki/Robot_policy)

DBpedia
- DBpedia runs a monthly automated extraction ("normally available on the 15th of each month") that "can break, in which case, the release is normally skipped"; "Latest Core" is about 100 of 4,000 files (2.5%) and feeds the public endpoint — [DBpedia Latest Core](https://www.dbpedia.org/resources/latest-core/)
- The public endpoint is stale: the resource for Erling Haaland declares `prov:wasDerivedFrom` English Wikipedia revision 1312259862, and that revision is dated 2025-09-19, about 14 months before this check (measured 2026-12-04) — [DBpedia SPARQL endpoint](https://dbpedia.org/sparql), [revision timestamp](https://en.wikipedia.org/w/api.php?action=query&prop=revisions&revids=1312259862&rvprop=timestamp&format=json)
- Football mapping quality on the endpoint (measured 2026-12-04): 194,850 resources typed `dbo:SoccerPlayer`; 33,599 resources have `dbo:managerClub`. Ron Atkinson has `dbo:managerClub` for Manchester United and 13 `dbo:careerStation` nodes, but each station carries only `dbo:team`, a start year in `dbo:years` (for example `1959-01-01`), and for playing spells `dbo:numberOfMatches`/`dbo:numberOfGoals`. End years are lost: raw `dbp:manageryears` holds only integers 1971, 1974, 1978, 1981 … and the station for Atlético Madrid has just `years 1988`. Infobox update dates are mangled (`dbp:clubUpdate = 0001-09-14`) — [DBpedia SPARQL endpoint](https://dbpedia.org/sparql)

Existing parsers and published extracts
- Wikidata bots have already imported infobox careers into P54: bot "B0ttle" (approved 6 March 2016) imports football club history from French Wikipedia infoboxes into P54 with P580/P582 qualifiers, with English Wikipedia planned as a later gap-filler — [Wikidata bot request: B0ttle](https://www.wikidata.org/wiki/Wikidata:Requests_for_permissions/Bot/B0ttle)
- GitHub repository search for "infobox football biography", "wikipedia footballer infobox parser" and "wikipedia football squads scraper" returned 0 repositories each (measured 2026-12-04) — [GitHub search API](https://api.github.com/search/repositories?q=infobox+football+biography)
- Web search surfaced only small projects: `wikiscript/football.json` (converts Wikipedia player/squad pages to JSON; maintainers unsure it is used) and `kaiomurz/fb_mirror` (sparse README) — [wikiscript/football.json](https://www.github.com/wikiscript/football.json), [kaiomurz/fb_mirror](https://github.com/kaiomurz/fb_mirror)

### Inferences
- For manager tenures the infobox is the single biggest available upgrade over Wikidata: roughly 43,000 English articles have a managerial block, against 7,027 Wikidata football managers with any P6087 (see section 3). Infobox years are year-precision; exact appointment and departure dates need the club "List of … managers" tables (about 150 clubs).
- Infobox appearances are league-only by convention and are only as fresh as `club_update`; for retired players they are stable, for active players they should be shown with the "as of" date or not used.
- Recommended extraction order: (1) Hugging Face `wikimedia/structured-wikipedia` or a free Enterprise snapshot for all infoboxes in one download, no crawling; (2) the `enwiki` pages-articles dump parsed with mwparserfromhell or wikitextparser when raw template parameters are needed (the Enterprise parser is beta and may flatten numbered parameters); (3) the Action API (`action=raw` / `action=parse&prop=wikitext`) only for small top-ups, for example 40 squad pages and 150 manager lists, well within the robot policy.
- Squad pages give a complete, uniformly templated World Cup and Euros squad source (40 pages) with linked player and club article titles, which resolve to Wikidata QIDs through sitelinks the pipeline already loads. That makes joining to existing Wikidata data straightforward.
- DBpedia adds nothing over parsing the infobox directly: it is derived from the same infobox, is over a year stale on the public endpoint and loses end years.
- No maintained, published, openly licensed extract of footballer infoboxes was found; the pipeline would need its own parser. This is a small job because the parameter scheme is regular.

### Gaps
- No published study quantifying infobox versus Wikidata P54 completeness was found; the comparison above is from spot checks and counts, not a full audit.
- Not verified in this session: the current dump cadence for `enwiki` (DBpedia's page says Wikipedia dumps appear "around the 10th" of the month), and the licences of mwparserfromhell and wikitextparser.
- Whether the Enterprise Structured Contents infobox tree preserves every numbered parameter of "Infobox football biography" (for example `manager_years7`) was not tested.
- DBpedia's licence was not stated on the page fetched; its mapping wiki for the football infobox was not inspected.
- Kaggle's licence label for the Wikimedia structured dataset was not confirmed.

## 2. Licence obligations: Wikipedia-derived facts (CC BY-SA 4.0) versus Wikidata (CC0) in a commercial game

### Takeaway
Bare facts (who played for whom, when, how many caps) are not protected by copyright, and Creative Commons says using facts from a CC-licensed source does not by itself require attribution; the residual risk is the database right, which CC BY-SA 4.0 covers when a "substantial portion" is extracted and shared, and which Wikimedia's own terms have contributors waive. Wikidata is CC0 with no obligations. The usual practical answer is to attribute Wikipedia anyway, never copy prose, keep provenance, and not republish the extracted table as a standalone download.

### Cited Findings
- Wikimedia Terms of Use, section 7.1: "Where you own Sui Generis Database Rights covered by CC BY-SA 4.0, you waive these rights. As an example, this means facts you contribute to the projects may be reused freely without attribution." — [Wikimedia Foundation Terms of Use](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use)
- Terms of Use re-use rules for text: attribution "Through hyperlink (where possible) or URL to the page or pages that you are reusing" (or a list of authors); and for modifications, "you agree to license the modified or added content under CC BY-SA 4.0 or later" — [Wikimedia Foundation Terms of Use](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use)
- Wikipedia's re-use guide: "To re-distribute a text page in any form, provide credit to the authors"; "you must indicate in a reasonable fashion that the original work has been modified"; "Each copy or modified version that you distribute must include a licensing notice" — [Wikipedia:Reusing Wikipedia content](https://en.wikipedia.org/wiki/Wikipedia:Reusing_Wikipedia_content)
- Wikimedia legal team's note on database rights (last edited 2 November 2025): "factual data is not protected by copyright"; in the US protection "covers only the selection and organization of the data, not the data itself"; the EU Directive protects against extracting "all or a substantial part of the database" and against "repeated and systematic extraction" of insubstantial parts; advice: "In the absence of a license, copying all or a substantial part of a protected database should be avoided" and "For EEA and UK databases, bots or other automated ways of extracting data should also be avoided" — [Wikilegal/Database Rights](https://meta.wikimedia.org/wiki/Wikilegal/Database_Rights)
- Creative Commons data FAQ: using "the facts and ideas embedded within the contents will not require attribution" unless the use also implicates copyright in the database structure; where sui generis database rights apply under a 4.0 licence, "you must attribute the licensor if you share a substantial portion of the database contents"; share-alike then applies to a publicly shared database that includes a substantial portion; "There is no clearly defined rule or standard for what constitutes a 'substantial portion'" and "using several insubstantial portions can add up to a substantial portion"; outside jurisdictions with the database right you generally need not comply unless copyright is implicated — [Creative Commons wiki: Data](https://wiki.creativecommons.org/wiki/Data)
- CC BY-SA 4.0 legal code: section 2(a)(2) "where Exceptions and Limitations apply to Your use, this Public License does not apply"; section 4(b) "the database in which You have Sui Generis Database Rights (but not its individual contents) is Adapted Material"; section 4(c) "You must comply with the conditions in Section 3(a) if You Share all or a substantial portion"; section 8(a) the licence "does not, and shall not be interpreted to, reduce, limit, restrict, or impose conditions on any use" that could lawfully be made without permission — [CC BY-SA 4.0 legal code](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en)
- Wikidata: "Copyrights of structured data in the main, Property, Lexeme, and EntitySchema namespaces are waived" using CC0; Wikipedia text is under GFDL and CC BY-SA 4.0 — [Wikimedia dumps legal page](https://dumps.wikimedia.org/legal.html)
- WMF on the 4.0 upgrade: "CC BY-SA 4.0 International includes new requirements for database rights, in jurisdictions where those rights exist"; the waiver was adopted "To avoid introducing new ambiguity around the requirements for factual contributions of data sets"; "Wikidata will continue to use CC0 for contributions, which will make it easy to add and share factual data on the project" — [Meta: Terms of use / Creative Commons 4.0 FAQ](https://meta.wikimedia.org/wiki/Terms_of_use/Creative_Commons_4.0/FAQ)
- UK position after Brexit: "Only UK citizens, residents, and businesses are eligible for database rights in the UK" for databases created on or after 1 January 2021 (guidance published 30 January 2020) — [GOV.UK: Sui generis database rights](https://www.gov.uk/guidance/sui-generis-database-rights)
- The Wikimedia structured dataset card asks reusers to credit Wikipedia, give the article title and URL, state CC BY-SA 4.0 and disclose modifications — [Hugging Face: wikimedia/structured-wikipedia](https://huggingface.co/datasets/wikimedia/structured-wikipedia)

### Inferences
- Showing a question such as "Which club did X manage from 1981 to 1986?" built from an infobox fact reuses a fact, not protected expression. On the Creative Commons reading that needs no attribution and triggers no share-alike on the game or its code. Share-alike could at most attach to a republished database that contains a substantial portion of Wikipedia's contents, not to the app.
- The database-right risk for a UK developer looks low for three stacked reasons: the Wikimedia Foundation is a US body and so is not an eligible maker for a new UK database right; contributors waive database rights under the Terms of Use; and CC BY-SA 4.0 licenses the right anyway on attribution. This is an inference from the cited texts, not a ruling, and a solicitor should confirm it.
- Practical compliance steps consistent with the sources: (1) keep Wikidata-sourced and Wikipedia-sourced fields separately tagged in the pipeline; (2) store the article title, URL and revision id for every Wikipedia-derived fact; (3) put a credits screen in the app: "Some facts are derived from Wikipedia, available under CC BY-SA 4.0" with links to Wikipedia and the licence, plus a Wikidata (CC0) credit as a courtesy; (4) never copy article sentences, lead text or images into questions; (5) do not publish the extracted fact table as a download or API, or if you ever do, release that table under CC BY-SA 4.0 with attribution; (6) follow the robot policy or use dumps/Enterprise so the collection method is not itself a terms problem.
- Wikidata needs no attribution, but data in Wikidata that was bot-imported from Wikipedia infoboxes (see the B0ttle bot) is still offered by Wikidata as CC0; the game can rely on Wikidata's stated licence.
- Datasets that are themselves CC BY-SA 4.0 and are taken wholesale (for example the Fjelstul database) are different from picking facts out of Wikipedia: loading the whole squads table is plainly a "substantial portion", so attribution is required and share-alike would apply to any redistributed derivative database.

### Gaps
- No Wikimedia Foundation statement was found that addresses commercial games or infobox extraction specifically; the guidance is general.
- No UK case law on extracting facts from a CC BY-SA crowd-sourced database was found. The GOV.UK page does not say what happens to databases made before 2021 by non-UK, non-EEA makers.
- Personality/image rights and UK GDPR for living players' birth dates are outside this brief and were not researched here.

## 3. Wikidata properties for managers, football bots, and cross-reference identifiers with fill rates

### Takeaway
Wikidata's manager data is thin by any route: only about 8% of football club items have a head coach statement, only about a fifth of head-coach statements carry a start date, and only about 16% of people with occupation "football manager" have any "coach of sports team" statement. Identifier coverage is much better (Transfermarkt player ID on 56% of footballers), so Wikidata is strongest as the join key to other sources rather than as the manager source.

### Cited Findings
All counts in this section were measured 2026-12-04 against the live service — [Wikidata Query Service](https://query.wikidata.org/)

Manager properties
- P286 "head coach" (on the club or team item): 72,453 statements on 48,743 distinct subjects across all sports; only 15,290 statements (about 21%) have a start time (P580) qualifier.
- Of 41,825 items that are directly instance of association football club (Q476028), 3,347 (about 8%) have any P286.
- P6087 "coach of sports team" (on the person): 23,107 statements; 16,257 P6087 statements have a start-time qualifier.
- 44,288 people have occupation association football manager (Q628099); 7,027 of them (about 16%) have any P6087.
- Manchester United (Q18656) P286 holds 13 dated statements and starts at Alex Ferguson (1986-11-06). No Busby, Docherty, Sexton or Atkinson. It is current: it runs through Ruben Amorim (to 2026-01-05), Darren Fletcher, Michael Carrick (2026-01-13 to 2026-11-12) and Mauricio Pochettino (from 2026-11-18).
- The inverse route (people with P6087 = Manchester United) returns 43 statements, 24 of them undated, and mixes managers with assistants and youth or goalkeeping coaches (for example Rui Faria, Eric Harrison, Tony Strudwick, Silvino Louro). It includes Busby (1945–1969, 1970–1971) but not Atkinson, Sexton or Docherty. Some dates are year-rounded and wrong at day level (Ralf Rangnick 2021-01-01 to 2022-01-01; Erik ten Hag 2022-01-01 to 2024-01-01), disagreeing with the P286 dates for the same tenure.

Player spells and appearances
- 393,557 footballers (P106 = Q937857); 263,932 (67%) have at least one P54; 373,357 (95%) have a birth date (P569).
- P54 "member of sports team": 1,665,702 best-rank statements across all sports; 686,137 P54 statements carry a P1350 "number of matches played" qualifier.

Identifier properties (total statements; labels as currently shown on Wikidata)
- P2446 Transfermarkt player ID: 221,524 (221,289 footballers, 56% of footballers).
- P3537 FootballDatabase.eu person ID: 220,976.
- P2369 "Soccerway/Scorebar player ID (archived)": 128,276.
- P5750 FBref player ID: 114,829.
- P2020 "WorldFootball.net person ID (old)": 97,190.
- P2574 National-Football-Teams.com player ID: 59,493.
- P3047 playmakerstats.com player ID: 54,546.
- P3726 EU-Football.info player ID: 31,205.
- P2447 Transfermarkt manager ID: 31,181.
- P1469 "FIFA player ID (archived)": 24,510.
- P2193 Soccerbase player ID: 22,595.
- P2276 UEFA player ID: 21,920.
- P12606 Barry Hugman's Footballers player ID: 20,787.
- P3660 FootballFakts.ru person ID: 18,768.
- P2458 Mackolik.com player ID: 11,558.
- P4023 German Football Association person ID: 8,275.
- P3681 ESPN FC player ID: 6,251.
- P12551 11v11 player ID: 5,014.
- P12539 "Premier League player ID (archived)": 4,934.
- P7608 Englandstats.com player ID: 1,280.
- P2195 Soccerbase manager ID: 1,073.
- P9277 LFChistory.net player ID: 652.

Projects and bots
- Wikidata's WikiProject Association football page gives no property guidance for managers: linked subpages including "Managers" do not exist, and it publishes no coverage statistics — [Wikidata:WikiProject Association football](https://www.wikidata.org/wiki/Wikidata:WikiProject_Association_football)
- Bot B0ttle (approved 6 March 2016): imports football club history from French Wikipedia infoboxes into P54 with P580/P582, adding dates to existing claims and logging conflicts; English Wikipedia planned later — [Bot request: B0ttle](https://www.wikidata.org/wiki/Wikidata:Requests_for_permissions/Bot/B0ttle)
- Bot NiraliBot: extracts Soccerway IDs from English Wikipedia's Soccerway template category and adds P2369 — [Wikidata bot requests search](https://www.wikidata.org/w/index.php?search=intitle%3A%22Requests+for+permissions%2FBot%22+Soccerway&ns4=1)
- The same infobox-to-P54 pattern was approved for rugby (Symac bot 7, approved 12 December 2014, French Wikipedia infoboxes, 3,857 players) — [Bot request: Symac bot 7](https://www.wikidata.org/wiki/Wikidata:Requests_for_permissions/Bot/Symac_bot_7)
- "Reep" is a CC0 football identity register "derived from Wikidata": 444,707 people (players and coaches, coaches keyed by Transfermarkt manager ID), 45,337 teams, about 50 provider ID keys per person (Transfermarkt, FBref, Soccerway, Sofascore, Opta, WhoScored, API-Football, ESPN and others). The v0 CSV register is frozen at release 2026.25 (21 June 2026), with a successor at reep.football — [withqwerty/reep](https://github.com/withqwerty/reep)

### Inferences
- P286 is the better-modelled property (dated, head coach only) but covers recent decades only; P6087 is broader in time but undated in more than half of the Manchester United cases and does not distinguish manager from assistant. Neither can be made reliable by query design alone; the missing tenures simply are not there.
- P54 playing spells in Wikidata largely trace back to Wikipedia infobox imports from 2016 onward (French first), which explains year-precision dates and why the managerial block, which the bot did not import, is missing.
- The practical fix for managers is to take tenures from English Wikipedia (infobox `manager_*` fields, club manager lists) and key them to Wikidata QIDs via sitelinks, keeping P286 as a cross-check for post-1990 top-flight clubs.
- The label changes on several identifier properties ("archived", "old") suggest those external sites changed ID scheme or closed; Transfermarkt player ID and FBref ID are the most useful live join keys, and Barry Hugman's and 11v11 IDs are useful for English league history.
- The 67% P54 figure means a third of Wikidata footballers have no club spell at all; these are mostly the long tail without an English article.

### Gaps
- Counts that timed out on the query service: P54 statements with a start-time qualifier, and footballers with an English Wikipedia sitelink. The share of P54 spells that are dated is therefore unmeasured.
- ENFA (English National Football Archive) and worldfootball.net manager identifier properties were not located (property search was rate-limited).
- The reported problems of corrupted labels and women's-team spells recorded against the men's club item were not measured; no Wikidata project page documenting either issue was found.
- P39 "position held" was not found in use for football management in the spot checks (Sexton's only P39 is "Booker Prize judge"); no project guidance recommending it for managers was found.
- No evidence was found of a bot importing spells or tenures from Transfermarkt, Soccerway or worldfootball.net into Wikidata; the bot requests found import identifiers or Wikipedia infobox data only.

## 4. Other open datasets: licence, coverage, fields, freshness, maintainer

### Takeaway
Very few datasets are both genuinely open and useful for people facts. The cleanly licensed ones (openfootball, martj42, footballcsv, engsoccerdata) are match results; the ones with player careers are scrapes of Transfermarkt or sofifa carrying a CC0 label their upstream does not support; the best squad database (Fjelstul) is CC BY-SA 4.0 and derived from Wikipedia.

### Cited Findings

transfermarkt-datasets (dcaribou)
- Repository licence is CC0-1.0; the Kaggle mirror "Football Data from Transfermarkt" is labelled "CC0: Public Domain", last updated 2026-09-05 (measured 2026-12-04) — [GitHub API](https://api.github.com/repos/dcaribou/transfermarkt-datasets), [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/davidcariboo/player-scores)
- 12 tables: competitions, clubs, players, games, appearances, player_valuations, club_games, game_events, game_lineups, transfers (175,000+), countries, national_teams. 88,000+ games, 50,000+ players, 1,890,000+ appearances, 65 competitions, 790+ clubs. No managers or coaches table. Hosted on Kaggle and Cloudflare R2 (zip, DuckDB, CSV) — [dcaribou/transfermarkt-datasets](https://github.com/dcaribou/transfermarkt-datasets)
- Status: "Updates are paused. The dataset is current to 6 July 2026"; the pipeline "stopped completing successfully in mid-July 2026" with "no estimated date for updates to resume"; 2026/27 squads are not covered — [README](https://raw.githubusercontent.com/dcaribou/transfermarkt-datasets/master/README.md)
- The README contains no legal disclaimer and no statement of permission from Transfermarkt; it says only that the data is built from Transfermarkt data, via a scraper pipeline — [README](https://raw.githubusercontent.com/dcaribou/transfermarkt-datasets/master/README.md)
- Transfermarkt's position as relayed on the R package developers' list (January–February 2018): legal notice "Der Inhalt dieser Website ist urheberrechtlich geschützt" and "Eine kommerzielle Weitervermarktung des Inhalts ist untersagt"; and from Transfermarkt by email: "Basically our data is copyrighted under German law by Transfermarkt, so there is no license whatsoever" and "we're also no friends of data scraping and tend to block bots more and more" — [R-pkg-devel thread, 2018](https://stat.ethz.ch/pipermail/r-package-devel/2018q1/002405.html)

Kaggle
- European Soccer Database (hugomathien/soccer): licence "Database: Open Database, Contents: © Original Authors" (ODbL on the database, contents not relicensed); last updated 2016-10-23 (measured 2026-12-04) — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/hugomathien/soccer)
- It has more than 25,000 matches and 10,000 players across leagues in 10 European countries, scraped from several sites with Scrapy — [Hugging Face mirror](https://huggingface.co/datasets/julien-c/kaggle-hugomathien-soccer)
- FIFA 23 complete player dataset (stefanoleone992): labelled "CC0: Public Domain", last updated 2023-01-29 (measured 2026-12-04) — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/stefanoleone992/fifa-23-complete-player-dataset)
- A mirror of the EA Sports FC 24 edition names sofifa.com as the source and CC0 as the licence — [DagsHub mirror](https://www.dagshub.com/DagsHub/open-source-ml-datasets/src/main/EA_SPORTS)

openfootball / football.db
- Organisation of 36 repositories labelled CC0-1.0, actively maintained (football.json updated 3 December 2026, england 1 December 2026). Content is fixtures and results in Football.TXT and JSON — [openfootball](https://github.com/openfootball)
- `openfootball/worldcup` (CC0 1.0 Universal, last push 2026-10-21) contains `squads.txt` for the 20 tournaments 1930–2014, but not 2018, 2022 or 2026. Format per player: shirt number, position, name, and club as a trailing comment (for example `(1) GK Antonio Roma ## -, Boca Juniors`); no birth dates. The repository has `wikipedia`, `rsssf` and `planetworldcup` folders (measured 2026-12-04) — [openfootball/worldcup](https://github.com/openfootball/worldcup), [1966 squads file](https://raw.githubusercontent.com/openfootball/worldcup/master/1966--england/squads.txt)
- `openfootball/euro` (CC0-1.0, last push 2026-06-26) has tournament folders 1960–2028 but squad files only for Euro 2020 (folder 2021) and Euro 2024 (measured 2026-12-04) — [GitHub API tree](https://api.github.com/repos/openfootball/euro/git/trees/master?recursive=1)
- `openfootball/players` exists (CC0, folders by continent) but its contents were not inspected — [GitHub API tree](https://api.github.com/repos/openfootball/players/git/trees/master?recursive=1)

footballcsv
- `footballcsv/england`: CC0-1.0, last push 2023-05-28 (measured 2026-12-04) — [GitHub API](https://api.github.com/repos/footballcsv/england)

engsoccerdata (jalapic)
- No formal licence: "Free to use for non-commerical use" and "please note the source (i.e. me!)". Match results only: England top four tiers 1888–2025, FA Cup 1871–2016, plus Spain, Italy, Germany, Netherlands, France, Scotland and others; no player or manager data. Version 0.1.8 dated 5 February 2026. Sources listed include footballcsv, Wikipedia, RSSSF, ESPN, 11v11, worldfootball.net and football-data.co.uk — [jalapic/engsoccerdata](https://github.com/jalapic/engsoccerdata)

Fjelstul World Cup Database
- "The Fjelstul World Cup Database and the `worldcup` package are both published under a CC-BY-SA 4.0 license." A separate WorldCups.ai download is CC-BY-NC-SA 4.0. Citation requested; attribution must include author, copyright notice, licence link, repository link and an indication of modifications — [jfjelstul/worldcup](https://github.com/jfjelstul/worldcup)
- "The data in the Fjelstul World Cup Database is coded based on information from Wikipedia", with some cross-checking against FIFA match reports. Version 1.2.0 dated 19 July 2023; GitHub last push 2026-06-11 — [jfjelstul/worldcup](https://github.com/jfjelstul/worldcup), [GitHub API](https://api.github.com/repos/jfjelstul/worldcup)
- 27 datasets including squads, players, managers, manager_appointments, player_appearances, goals, bookings, substitutions, award_winners. `tournaments.csv` has 30 rows ending "WC-2022": 22 men's tournaments 1930–2022 and 8 women's 1991–2019. No 2023 Women's World Cup and no 2026 (measured 2026-12-04) — [tournaments.csv](https://raw.githubusercontent.com/jfjelstul/worldcup/master/data-csv/tournaments.csv)
- Column headers (measured 2026-12-04): squads = `tournament_id, tournament_name, team_id, team_name, team_code, player_id, family_name, given_name, shirt_number, position_name, position_code` (13,843 rows; no club field); players = `player_id, family_name, given_name, birth_date, female, goal_keeper, defender, midfielder, forward, count_tournaments, list_tournaments, player_wikipedia_link`; managers = `manager_id, family_name, given_name, female, country_name, manager_wikipedia_link`; manager_appointments = `tournament_id, …, team_name, manager_id, family_name, given_name, country_name` — [squads.csv](https://raw.githubusercontent.com/jfjelstul/worldcup/master/data-csv/squads.csv), [players.csv](https://raw.githubusercontent.com/jfjelstul/worldcup/master/data-csv/players.csv)
- DataHub re-hosts it as "football/worldcup" under CC-BY-SA 4.0, attributed to Fjelstul, header dated 9 June 2026 — [DataHub: football/worldcup](https://datahub.io/football/worldcup)

martj42 international results
- CC0-1.0; last push 2026-11-23 (measured 2026-12-04). Files: results.csv (date, teams, scores, tournament, city, country, neutral) from 1872, shootouts.csv, goalscorers.csv (scorer name, own goal, penalty), former_names.csv. No squads. Sources: "several sources including but not limited to Wikipedia, rsssf.com" and association websites — [martj42/international_results](https://github.com/martj42/international_results), [GitHub API](https://api.github.com/repos/martj42/international_results)

StatsBomb open data
- Governed by the "StatsBomb Public Data User Agreement" (last updated 8 September 2023), not an open licence. Clause 1.2: "The User may not: 1.2.1. edit, distort, distribute, reproduce, sell or in any way provide the data to any external or third party; 1.2.2. commercially exploit the data or any analysis derived from the use of the Service". Clause 1.4 requires the StatsBomb logo on published analysis. Clause 7: "all data provided through the Service, is the property of StatsBomb". Governed by the law of England and Wales — [StatsBomb LICENSE.pdf](https://raw.githubusercontent.com/statsbomb/open-data/master/LICENSE.pdf)
- Data types: competitions, matches, events, lineups per match, and 360 data for selected matches — [statsbomb/open-data](https://github.com/statsbomb/open-data)

soccerdata (Python package) and worldfootballR
- soccerdata is a set of scrapers, not a dataset. Supported sources: ClubElo, ESPN, FBref, Football-Data.co.uk, Sofascore, SoFIFA, Understat, WhoScored. FotMob support was removed at that site's request. The docs ask users to scrape "in compliance with the terms of service of the websites" — [soccerdata data sources](https://soccerdata.readthedocs.io/en/latest/datasources/), [soccerdata releases](https://github.com/probberechts/soccerdata/releases)
- worldfootballR (FBref, Transfermarkt, Understat) is archived on GitHub; last push 2025-09-18 (measured 2026-12-04) — [GitHub API](https://api.github.com/repos/JaseZiv/worldfootballR)
- Sports Reference (FBref) data-use policy: "you should not create websites or tools based on data you scrape from Sports Reference or any of our sites or use our data to train generative artificial intelligence models without our permission", while noting "copyright law is clear that facts cannot be copyrighted" (as returned by search; the page itself refused automated fetch) — [Sports Reference: Data Use](https://www.sports-reference.com/data_use.html)

Club Elo
- Club ratings, fixtures and probabilities by club and country; no people data. No terms of use, licence or attribution statement appears on the API page — [clubelo.com/API](http://clubelo.com/API)

Academic and research datasets
- "Towards a Comprehensive Ontology and Dataset for Football Players" (Ángel Iglesias Préstamo, Universidad de Oviedo; Zenodo v2, 13 May 2024): CC0; a 49 MB RDF/Turtle file of players "built upon data retrieved from Transfermarkt" with position, personal information, current club and career history — [Zenodo 11202585](https://zenodo.org/records/11202585)
- "Network dynamics of the football transfer market in the 10 major European leagues from 1992 to 2022" (Capozzi, Università di Torino; Mendeley Data v1, 9 October 2023): CC BY 4.0; player transfers 1992–2022 involving the top divisions of ten leagues; source not stated on the record — [Mendeley Data rv7hktj86h](https://data.mendeley.com/datasets/rv7hktj86h/1)
- "Soccer Player Transfer Dataset" (SPTD): published in IEEE Data Descriptions, CC BY 4.0, hosted on Kaggle, per its author — [Author's post](https://otaviofbrito.github.io/posts/soccer-player-transfer-dataset)

Official bodies and national associations
- No football association open-data portal offering player or squad data under an open licence was found. Football DataCo states that fixture lists "do not benefit from any protection under UK or EU law and as such no licence is required to reproduce fixture lists"; other match data is licensed — [Football DataCo FAQs](https://www.football-dataco.com/faqs)

Other
- `risingtransfers/world-cup-2026-data`: all 48 squads (1,363 players) for the 2026 World Cup with per-90 stats, CC BY 4.0 — [openfootball/awesome-football](https://github.com/openfootball/awesome-football)
- `DatapulseResearch/world-cup-players-abroad`: CC BY 4.0, aggregate foreign-based share of World Cup squads 1990–2026 (no player rows), built from transfermarkt.de and FIFA squad lists — [dev.to article](https://dev.to/mlvolkmar/the-bosman-effect-in-one-open-dataset-how-world-cup-squads-went-global-1990-to-2026-5hk8)

### Inferences
- A CC0 label applied by a scraper to someone else's database cannot grant rights the scraper never had. For transfermarkt-datasets, the Zenodo ontology dataset, the sofifa/EA datasets and the European Soccer Database, the stated licence and the legitimacy of the upstream are two different things, and the upstream does not support commercial reuse (Transfermarkt says so explicitly; the European Soccer Database says "Contents: © Original Authors"). For a commercial UK game these are unsafe as a wholesale source. Transfermarkt is an EU-based maker, so the database right is live in the EU.
- transfermarkt-datasets is also operationally unreliable now: paused since July 2026, which is consistent with Transfermarkt's stated intent to block bots.
- The datasets that are clean and commercial-safe (openfootball, martj42, footballcsv) carry match facts, which could support result- and goalscorer-based questions but not careers or managers. engsoccerdata and StatsBomb are explicitly non-commercial and must not be used.
- EA/sofifa datasets additionally contain EA's proprietary ratings; even ignoring provenance they only cover 2014 onward and one club per player per edition.
- None of the open datasets found contains club manager tenures. The only structured manager data found outside Wikipedia/Wikidata is World Cup manager appointments in the Fjelstul database.

### Gaps
- Transfermarkt's current terms of use could not be fetched (site blocks the tool); the quoted position dates from 2018 and is relayed through a mailing list.
- "Football Manager" exports: no dataset or licence information was found.
- data.world: nothing verified. Hugging Face: beyond the Wikimedia structured dataset and Kaggle mirrors, no football career dataset was verified (`VaidhyaMegha/football-kg` appeared in search but was not inspected).
- Kaggle page text for the European Soccer Database (seasons, named source sites) could not be read; the 2008–2016 coverage and source sites commonly cited for it are unverified here.
- StatsBomb's competition list and lineup fields were not inspected, since the licence already rules it out.
- FIFA and UEFA terms for their published squad lists and technical reports were not retrieved.
- The provenance of openfootball's squad files (its repository has `wikipedia` and `rsssf` folders) and RSSSF's own reuse terms were not examined.
- The sources behind the Mendeley and SPTD transfer datasets were not confirmed.

## 5. Per-dataset matrix: spells or squads, manager data, tournament squads, commercial use, upstream taint

### Takeaway
Only Wikidata, Wikipedia-derived data and the Fjelstul database combine people data with a licence a commercial game can rely on; everything else either lacks people data or sits on an upstream whose terms forbid the reuse.

### Cited Findings

| Source | Player–club spells or squads with years | Manager data | World Cup / Euros squads | Stated licence; commercial use | Upstream concern | Source |
|---|---|---|---|---|---|---|
| Wikidata | P54 spells on 67% of 393,557 footballers | P286 and P6087, sparse | Not as squads | CC0; yes | Partly bot-imported from Wikipedia infoboxes | [WDQS](https://query.wikidata.org/), [dumps legal](https://dumps.wikimedia.org/legal.html) |
| English Wikipedia infoboxes and lists | Yes: clubs, years, league apps and goals on about 216,000 articles | Yes: about 43,000 infoboxes; club manager lists with exact dates | Yes: one squads page per World Cup (23) and Euros (17) | CC BY-SA 4.0; yes with attribution, facts freely reusable | None beyond the licence | [Template doc](https://en.wikipedia.org/wiki/Template:Infobox_football_biography), [Terms of Use](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use) |
| Wikimedia structured-wikipedia (HF/Kaggle) | Same infoboxes, pre-parsed, snapshot 13 May 2026 | Same | Tables included | CC BY-SA 4.0; yes | Beta parser | [HF card](https://huggingface.co/datasets/wikimedia/structured-wikipedia) |
| DBpedia | Career stations with start year only | `dbo:managerClub`, no end years | No | Not confirmed in session | Endpoint data from September 2025 | [DBpedia SPARQL](https://dbpedia.org/sparql) |
| Fjelstul World Cup Database | World Cup squads only (no clubs) | World Cup manager appointments | World Cup men 1930–2022, women 1991–2019; no Euros | CC BY-SA 4.0; yes with attribution and share-alike | Coded from Wikipedia | [Repo](https://github.com/jfjelstul/worldcup) |
| openfootball worldcup / euro | World Cup squads 1930–2014 with club; Euros 2020 and 2024 squads | No | Partial | CC0; yes | Provenance of squad files not examined | [Repo](https://github.com/openfootball/worldcup) |
| martj42 international results | No (goalscorers only) | No | No | CC0; yes | Compiled from Wikipedia, RSSSF, associations | [Repo](https://github.com/martj42/international_results) |
| footballcsv | No | No | No | CC0; yes | Stale since May 2023 | [GitHub API](https://api.github.com/repos/footballcsv/england) |
| engsoccerdata | No | No | No | "non-commerical use"; no | Mixed third-party sources | [Repo](https://github.com/jalapic/engsoccerdata) |
| transfermarkt-datasets | Transfers table (175,000+), appearances, current club | No | National-team data for recent tournaments | CC0 label; label permits it, upstream does not | Scraped from Transfermarkt, which says "no license whatsoever"; paused July 2026 | [Repo](https://github.com/dcaribou/transfermarkt-datasets), [2018 thread](https://stat.ethz.ch/pipermail/r-package-devel/2018q1/002405.html) |
| Zenodo Transfermarkt ontology dataset | Career history (2024 snapshot) | Not stated | No | CC0 label | Same Transfermarkt origin | [Zenodo](https://zenodo.org/records/11202585) |
| Mendeley transfer network | Transfers 1992–2022, ten leagues | No | No | CC BY 4.0 | Source not stated | [Mendeley](https://data.mendeley.com/datasets/rv7hktj86h/1) |
| European Soccer Database (Kaggle) | Match line-ups for a fixed period; last updated 2016 | No | No | ODbL database, "Contents: © Original Authors" | Scraped from several sites | [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/hugomathien/soccer) |
| FIFA / EA FC player datasets (Kaggle) | One club per player per game edition | No | No | CC0 label | Scraped from sofifa.com; EA proprietary ratings | [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/stefanoleone992/fifa-23-complete-player-dataset), [mirror](https://www.dagshub.com/DagsHub/open-source-ml-datasets/src/main/EA_SPORTS) |
| StatsBomb open data | Match lineups for selected competitions | No | Selected tournaments | User agreement; commercial use prohibited | Proprietary | [LICENSE.pdf](https://raw.githubusercontent.com/statsbomb/open-data/master/LICENSE.pdf) |
| soccerdata / worldfootballR | Tools only; no data shipped | No | No | Code licence only | Each scraped site's terms apply; worldfootballR archived | [Docs](https://soccerdata.readthedocs.io/en/latest/datasources/), [GitHub API](https://api.github.com/repos/JaseZiv/worldfootballR) |
| Club Elo | No people data | No | No | None stated | — | [clubelo.com/API](http://clubelo.com/API) |
| Reep identity register | No spells; ID crosswalk for 444,707 people | Coach IDs | No | CC0; yes | Mostly Wikidata-derived; some IDs from provider databases; frozen June 2026 | [Repo](https://github.com/withqwerty/reep) |

### Inferences
- The realistic stack for a commercial trivia game is Wikidata (CC0) for identity, birth dates and playing spells; English Wikipedia (CC BY-SA 4.0, facts) for managerial tenures, appearances and tournament squads; openfootball and martj42 (CC0) for results and scorers; and optionally Fjelstul (CC BY-SA 4.0) as a cross-check on World Cup squads and managers.
- "Tainted" here means the published licence cannot be relied on to cover the upstream's rights; it does not mean individual facts in those datasets are protected. Using them as a private cross-check to find errors is a much lower exposure than loading them as the game's source, but that distinction is a judgement call for legal advice.

### Gaps
- No dataset was found that provides historical club squads by season under a clean open licence.
- Whether the Fjelstul squads rows could be joined to clubs requires Wikipedia squad pages anyway, since the squads table has no club column.

## 6. An open dataset of World Cup and European Championship squads for every tournament

### Takeaway
There is no single open dataset covering every World Cup and every Euros squad. World Cups are covered by the Fjelstul database (CC BY-SA 4.0, 1930–2022 men and 1991–2019 women, no clubs) and by openfootball (CC0, 1930–2014, with clubs, no birth dates); for the Euros nothing open exists beyond 2020 and 2024, so English Wikipedia's 17 squad pages are the only complete source.

### Cited Findings
- Fjelstul squads: one row per player per tournament with position and shirt number ("from 1954"); 13,843 rows across 30 tournaments; birth dates are in the separate players table with a Wikipedia link per player; no club column; nothing after the 2022 men's tournament — [jfjelstul/worldcup](https://github.com/jfjelstul/worldcup), [squads.csv](https://raw.githubusercontent.com/jfjelstul/worldcup/master/data-csv/squads.csv)
- openfootball World Cup squads: `squads.txt` exists for the 20 tournaments 1930–2014 with shirt number, position, name and club; none for 2018, 2022 or 2026 (measured 2026-12-04) — [GitHub API tree](https://api.github.com/repos/openfootball/worldcup/git/trees/master?recursive=1)
- openfootball Euros squads: only Euro 2020 and Euro 2024 (measured 2026-12-04) — [GitHub API tree](https://api.github.com/repos/openfootball/euro/git/trees/master?recursive=1)
- A web search for an all-tournaments Euros squad dataset found none; results were limited to single-tournament projects (for example `bydata/euro2024-viz`) and RSSSF pages of winning squads only — [bydata/euro2024-viz](https://github.com/bydata/euro2024-viz), [RSSSF: European Championship winning squads](https://rsssf.org/players/ekwinningsquads.html)
- 2026 World Cup squads: `risingtransfers/world-cup-2026-data` lists all 48 squads (1,363 players), CC BY 4.0 — [openfootball/awesome-football](https://github.com/openfootball/awesome-football)
- English Wikipedia has one squads page for each of 23 World Cups and 17 European Championships, in the `{{nat fs player}}` template with shirt number, position, linked name, birth date, caps and linked club (measured 2026-12-04) — [1966 FIFA World Cup squads wikitext](https://en.wikipedia.org/w/index.php?title=1966_FIFA_World_Cup_squads&action=raw), [English Wikipedia API](https://en.wikipedia.org/w/api.php?action=query&prop=categoryinfo&titles=Category:FIFA_World_Cup_squads%7CCategory:UEFA_European_Championship_squads&format=json)

### Inferences
- The lowest-effort complete solution is to parse the 40 English Wikipedia squad pages directly: about 40 requests, one template, and it yields the club-at-tournament and birth date that neither open dataset has in full. Fjelstul and openfootball then serve as independent cross-checks for the World Cup (they should agree on names and shirt numbers), which helps catch vandalism or parse errors.
- Women's tournament squads on Wikipedia follow the same template family, so the same parser should extend to Women's World Cups and Women's Euros; this was not tested.

### Gaps
- Category counts say 23 World Cup squad pages; whether that is 22 past men's tournaments plus 2026 or includes another page was not checked page by page.
- Template variants on older squad pages (for example `nat fs g player`, or pre-1950 pages lacking shirt numbers or club fields) were not surveyed.
- The licence and provenance of `risingtransfers/world-cup-2026-data` were taken from a third-party list, not its own repository.
