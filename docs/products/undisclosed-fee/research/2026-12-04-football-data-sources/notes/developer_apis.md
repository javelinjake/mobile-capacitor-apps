# Developer-priced football data APIs as historical fact sources for trivia

Research date: 4 December 2026. All pages were read on that date unless a different date is given.

How to read these notes:

- "Documented" means the provider's own page says it. "Vendor blog" means a competitor's marketing post, which is not independent.
- Three sources could not be read directly and are marked each time they are used:
  - api-football.com and api-sports.io return HTTP 403 (a Cloudflare bot check) to automated fetches. Everything about API-Football below comes from search-engine summaries of its pages or from third parties. I did not try to get round the check.
  - thesportsdb.com terms page returned HTTP 502 on three attempts.
  - football-data.org terms page (api.football-data.org/register) returned 404 to a direct fetch; its text is known only through a search-engine summary.
- Quotes from terms of service were extracted by a summarising fetch tool. They are short fragments, not whole clauses. Read the original clause before relying on one.

## Which providers are really self-serve, and which are still alive

### Takeaway
Of the eleven named providers, eight are live and self-serve. Elenasport appears to be dead, Soccerdata API is closing on 1 January 2027 (moved to StatPal), and SportsDataIO is quote-only for commercial use.

### Cited Findings
- Sportmonks: public pricing, "14 day free trial", "A free tier you can start on right now" with "No card". — [Sportmonks pricing](https://www.sportmonks.com/football-api/plans-pricing/)
- football-data.org: public pricing table from €0 to €199 a month. — [football-data.org pricing](https://www.football-data.org/pricing)
- TheSportsDB: public pricing, Free / $9 / $20 a month. — [TheSportsDB pricing](https://www.thesportsdb.com/pricing)
- SportsDataIO: "Licenses are quoted per client"; a quote comes from the sales team after a requirements form. Its free "Discovery Lab" gives "free access to last season's data with no credit card" and "is licensed for personal, non-commercial use only". — [SportsDataIO data rights help](https://sportsdata.io/help/data-rights-and-licensing-questions)
- Goalserve: public price list per package and "We provide a free 30-day trial." — [Goalserve prices](https://www.goalserve.com/en/sport-data-feeds/soccer-api/prices)
- Soccersapi: pricing page offers "7-day free trial, 50% off your first month". — [Soccersapi pricing](https://soccersapi.com/pricing)
- Elenasport: elenasport.io shows a hosting placeholder reading "Sorry, the website has been stopped". — [elenasport.io](https://elenasport.io/)
- LiveScore-API: public pricing from €11 a month and a 14-day trial. — [live-score-api prices](https://live-score-api.com/prices)
- BallDontLie: has separate soccer APIs for EPL, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, MLS and World Cup, with public pricing. — [balldontlie.io](https://www.balldontlie.io/)
- Soccerdata API: "Existing customers can still Login and use the API until January 1, 2027"; the service has moved to StatPal API. — [soccerdataapi.com](https://soccerdataapi.com/)
- StatPal (successor): Starter $29 a month for any 2 sports, "Try any plan free for 14 days", no free tier. — [statpal.io](https://statpal.io/)
- APIFootball.com (not API-Football): public pricing, free plan "Free 4 ever" covering England Championship and France Ligue 2. — [apifootball.com](https://apifootball.com/)
- Other self-serve providers found: TheStatsAPI (7-day trial, claims "10 years of historical data on every plan") — [TheStatsAPI blog, 8 June 2026](https://thestatsapi.com/blog/best-historical-football-data-apis); Highlightly (free 100 requests/day, paid from $9.49/month, claims player profiles, career stats and transfer history) — [Highlightly blog, about June 2026](https://highlightly.net/blogs/best-football-apis-in-2026). Both are the vendors' own claims.

### Inferences
- SportsDataIO belongs with the sales-led providers for a commercial app, despite having a free non-commercial sandbox.
- Elenasport should be dropped. Soccerdata API should be dropped too: it shuts four weeks after this research date.

### Gaps
- football-api.com (the older sister product of LiveScore-API) was not checked separately.
- TheStatsAPI's pricing page returned 404, so its prices are unknown. Highlightly's own docs were not read; only its blog.

## How far back does player and squad data go (top five leagues, World Cups, Euros)?

### Takeaway
No developer-priced API documents squad or player-appearance data for the top leagues before 2000. The stated depths are: BallDontLie 2010, Goalserve 2016 for player stats, Soccersapi "up to 10 years", Soccerdata 7 years, Sportmonks "from the year 2000 for select competitions" with no per-league detail. None publishes a per-league, per-season table of squad coverage that I could read.

### Cited Findings
- Sportmonks: historical data is "available from the year 2000 for select competitions and leagues". The same page says that for earlier periods "Comprehensive player statistics beyond goals and appearances are often unavailable". — [Sportmonks historical data glossary](https://www.sportmonks.com/glossary/historical-football-data)
- Sportmonks Premier League page: "Historical fixtures, standings, top scorers, squads, and (where applicable) xG are available". It names no earliest season. Its top-scorer history runs "since 1999" and its champions list from 1992/93. — [Sportmonks Premier League API](https://www.sportmonks.com/football-api/premier-league-api/)
- Sportmonks: its coverage page gives no start seasons; it points to a "Coverage Finder" that rates each league "Excellent, Good or Basic". — [Sportmonks coverage](https://sportmonks.com/football-api/coverage/)
- football-data.org: "In case you call a Team Resource you get the squad for the current season." — [football-data.org API policies](https://docs.football-data.org/general/v4/policies.html)
- football-data.org: the only depth figure on the pricing page is "10 seasons of history" on the ML Pack Light plan, which has no squads or lineups. Depth is not stated for the plans that have squads. — [football-data.org pricing](https://www.football-data.org/pricing)
- football-data.org free tier covers 12 competitions including the Premier League, La Liga, Serie A, Bundesliga, Ligue 1, World Cup and European Championship. — [football-data.org coverage](https://www.football-data.org/coverage)
- BallDontLie EPL: "This API contains data from 2010-current." The rosters endpoint takes a required `team_id` and an optional `season`. — [BallDontLie EPL docs](https://epl.balldontlie.io/)
- Goalserve: "Historical stats feeds are available since 2016". — [Goalserve prices](https://www.goalserve.com/en/sport-data-feeds/soccer-api/prices). Historical results go back to 2006 and "Player statistics history since 2016". — [Goalserve feed description](https://www.goalserve.com/en/sport-data-feeds/soccer-api/description/5)
- Soccersapi: "Historical data: up to 10 years available where applicable." The team squad call takes an optional `season_id` for a past season's squad. — [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- Soccerdata API: "Historical Data - Up To 7 Years". — [soccerdataapi.com](https://soccerdataapi.com/)
- LiveScore-API: "92 Years" of "Historical Data", stated only on the €190/month Commentary plan. The page lists match lineups but no squads or player profiles. — [live-score-api prices](https://live-score-api.com/prices)
- APIFootball.com: documentation does not state how far back data goes. — [apifootball.com documentation](https://apifootball.com/documentation/)
- TheSportsDB: documentation lists per-player history lookups (former teams, honours, milestones, contracts) but states no season depth for squads. — [TheSportsDB documentation](https://www.thesportsdb.com/documentation)
- Vendor blog estimate: API-Football and Sportmonks "High (10–15+ years)"; football-data.org "typically last 5–10 seasons". — [iSports blog, 5 March 2026](https://www.isportsapi.com/en/blog/others-2271-top-10-historical-football-data-apis-(2026)-for-ai,-analytics-&-betting.html)

### Inferences
- LiveScore-API's 92 years is almost certainly match results, not squads: the page offers no squad or player-profile product.
- Season-squad data from any of these APIs cannot answer "played for both Arsenal and Chelsea" for players whose careers ended before about 2010, and for most providers before about 2016. Only a per-player career or transfer record could, which is the next question.
- For national teams, World Cups and Euros, no provider states a squad start year. BallDontLie has a World Cup API but its start year was not found.

### Gaps
- Sportmonks' earliest season with real squad rows for each of the five leagues is not published in any page I could read. It needs the Coverage Finder or a trial account calling the seasons endpoint.
- BallDontLie start years for La Liga, Serie A, Bundesliga, Ligue 1 and World Cup were not found; only the EPL docs state 2010.
- A search summary attributed to Sportmonks pages said earlier seasons carry only "result and scorer data" while recent seasons carry lineups and per-player statistics. I could not find the page it came from, so treat it as unconfirmed.

## Is there a player career or transfer history endpoint, independent of season squads?

### Takeaway
Sportmonks, TheSportsDB, Goalserve and Soccersapi each document one. None states how complete it is for players who retired before about 2005, and nothing I found suggests any of them is complete that far back.

### Cited Findings
- Sportmonks: six transfer endpoints including "GET Transfers by Player ID" and "GET Transfers by Team ID"; all return transfers "available within your subscription". No statement on depth. — [Sportmonks transfers endpoints](https://docs.sportmonks.com/v3/endpoints-and-entities/endpoints/transfers)
- Sportmonks Transfer entity fields: `date`, `from_team_id`, `to_team_id`, `type_id`, `amount`, `completed`, `career_ended`, `position_id`. — [Sportmonks entities](https://docs.sportmonks.com/v3/endpoints-and-entities/entities/other)
- Sportmonks Team Squad entity fields: `id`, `transfer_id`, `player_id`, `team_id`, `position_id`, `detailed_position_id`, `jersey_number`, `start`, `end`. — [Sportmonks team/player/squad/coach entities](https://docs.sportmonks.com/v3/endpoints-and-entities/entities/team-player-squad-coach-and-referee)
- Sportmonks lists transfers among features "included in every plan". — [Sportmonks data features per league](https://docs.sportmonks.com/v3/tutorials-and-guides/tutorials/data-features-per-league)
- TheSportsDB: `lookupformerteams.php?id={idPlayer}` returns a player's former teams (free limit 5 rows, premium 100). Also `lookuphonours` (5 / 500), `lookupmilestones` (5 / 100), `lookupcontracts` (1 / 100), `lookup_all_players.php?id={idTeam}` (10 / 3000). — [TheSportsDB documentation](https://www.thesportsdb.com/documentation)
- Goalserve: "Players career injuries and transfers history" is listed as a feed. — [Goalserve feed description](https://www.goalserve.com/en/sport-data-feeds/soccer-api/description/5)
- Soccersapi: `teams?t=transfers&id=TEAM_ID` returns arrivals and departures with fee and date; examples show some null `date` and null `player.id` values. The player profile carries "leagues and roles by season". — [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- Soccerdata API: a transfers call shows incoming and outgoing transfers per team. — [soccerdataapi.com](https://soccerdataapi.com/)
- football-data.org: the Person resource has only `currentTeam` with a `contract` (`start`, `until`); its matches are "this seasons' matches of that very player". — [football-data.org Person docs](https://docs.football-data.org/general/v4/person.html)
- BallDontLie EPL: no transfer or career history endpoint is documented. — [BallDontLie EPL docs](https://epl.balldontlie.io/)
- APIFootball.com: no transfer or career history endpoint. — [apifootball.com documentation](https://apifootball.com/documentation/)
- SportsDataIO (quote-only): Membership records have start and end dates and there is a "Memberships Historical" endpoint. — [SportsDataIO soccer data dictionary](https://sportsdata.io/developers/data-dictionary/soccer)

### Inferences
- Soccersapi's transfers are keyed by team, not by player, so building one player's full career means crawling every club.
- TheSportsDB's former-teams list is crowd-edited, so completeness will vary by how famous the player is. Famous retired players may well be covered; obscure ones are unlikely to be.
- Sportmonks is the only one with a documented by-player transfer endpoint and a `career_ended` flag, which makes it the best candidate to test for pre-2005 careers during the 14-day trial.

### Gaps
- No provider states completeness for players retired before 2005. This can only be settled by sampling (for example, look up Dennis Bergkamp, Gianfranco Zola and Ruud Gullit in each).
- Whether Sportmonks' transfer history needs the historical add-on, or is returned in full on any plan covering the league, is not stated.
- Goalserve's transfer-history fields and depth are not documented on public pages.

## Is there manager or coach history per club, with dates and a role field?

### Takeaway
No provider documents a club-by-club manager history with start date, end date and a head-coach / assistant / caretaker role. Most return only the current coach.

### Cited Findings
- Sportmonks: coach endpoints are all coaches, by ID, by country, search by name, and last updated. Includes are `sport, country, teams, statistics, nationality, trophies, player, fixtures, latest`. The only depth statement is that `latest` covers "fixtures played in the last 6 months". — [Sportmonks coaches endpoints](https://docs.sportmonks.com/v3/endpoints-and-entities/endpoints/coaches)
- Sportmonks: the coach's teams include "returns the team or teams the coach is currently associated with", and a team's coaches include "returns the current coaching staff for the team". — [Sportmonks coaches glossary](https://www.sportmonks.com/glossary/coaches/)
- Sportmonks: the entity page documents no coach-to-team record with `start`, `end`, `active` or `temporary` fields. — [Sportmonks team/player/squad/coach entities](https://docs.sportmonks.com/v3/endpoints-and-entities/entities/team-player-squad-coach-and-referee)
- football-data.org: the Team resource has one `coach` object with `id`, `firstName`, `lastName`, `name`, `dateOfBirth`, `nationality` and `contract` (`start`, `until`, as year-month). — [football-data.org Team docs](https://docs.football-data.org/general/v4/team.html)
- Soccersapi: "Coach profile with current team and country." No history. — [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- APIFootball.com: coaches appear only as current data (`coach_name`, `coach_country`, `coach_age`) in teams, events and lineups. — [apifootball.com documentation](https://apifootball.com/documentation/)
- BallDontLie EPL: no coach endpoint; manager names appear per match as `home_manager_name` and `away_manager_name`. — [BallDontLie EPL docs](https://epl.balldontlie.io/)
- Goalserve: the feed description lists profiles, squads and trophies but no coach data. — [Goalserve feed description](https://www.goalserve.com/en/sport-data-feeds/soccer-api/description/5)
- SportsDataIO (quote-only): has a Coach table with nationality and names. — [SportsDataIO soccer data dictionary](https://sportsdata.io/developers/data-dictionary/soccer)

### Inferences
- BallDontLie's per-match manager name, from 2010, could be turned into a list of who managed each Premier League club since 2010 (first and last match in charge). It would include caretakers without labelling them and has nothing before 2010.
- "Name a manager of Manchester United" needs a source outside this group for anything before 2010.

### Gaps
- Sportmonks' `teams` include on a coach may return dated records with a role in the actual response. I recall from older Sportmonks v3 responses that it carries `start`, `end`, `active`, `temporary` and `position_id`, but the pages read today do not document it, so this is unverified. A trial call to `/coaches/{id}?include=teams` would settle it.
- TheSportsDB stores managers as people records, and its former-teams lookup may apply to them. Not confirmed from the docs.

## Which identifying fields come with a player?

### Takeaway
Date of birth and nationality are standard everywhere. Full name plus common name is documented by Sportmonks, Soccersapi and SportsDataIO. No provider documents Wikidata or Transfermarkt ids on a page I could read; TheSportsDB probably has them but that is unverified.

### Cited Findings
- Sportmonks Player: `id`, `country_id`, `nationality_id`, `city_id`, `position_id`, `detailed_position_id`, `common_name`, `firstname`, `lastname`, `name`, `display_name`, `image_path`, `height`, `weight`, `date_of_birth`, `gender`. No Wikidata or Transfermarkt id. Coach records carry a `player_id` linking to the person's playing record. — [Sportmonks team/player/squad/coach entities](https://docs.sportmonks.com/v3/endpoints-and-entities/entities/team-player-squad-coach-and-referee)
- football-data.org Person: `id`, `name`, `firstName`, `lastName`, `dateOfBirth`, `nationality` (as a country name), `position`, `shirtNumber`, `lastUpdated`. — [football-data.org Person docs](https://docs.football-data.org/general/v4/person.html)
- BallDontLie EPL Player: `id`, `first_name`, `last_name`, `display_name`, `short_name`, `date_of_birth`, `age`, `height`, `weight`, `citizenship`, `preferred_foot`, `team_ids`. — [BallDontLie EPL docs](https://epl.balldontlie.io/)
- Soccersapi Player: `id`, `team_id`, `national_team_id`, `name`, `common_name`, `firstname`, `lastname`, `birthday`, `birthcountry`, `birthplace`, `position`, `foot`, `market_value`, `country`. In the docs' own examples `birthcountry` and `birthplace` are null. — [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- APIFootball.com: `player_birthdate`, `player_country` (empty in the examples), `player_age`. — [apifootball.com documentation](https://apifootball.com/documentation/)
- SportsDataIO (quote-only): Player has `CommonName`, first, last and short name. — [SportsDataIO soccer data dictionary](https://sportsdata.io/developers/data-dictionary/soccer)
- TheSportsDB: the documentation page does not list player fields; it points to an OpenAPI spec at `/api/spec/v1/openapi.yaml`. — [TheSportsDB documentation](https://www.thesportsdb.com/documentation)

### Inferences
- With no shared external id, matching players across providers (or to Wikidata) has to be done on name plus date of birth, as the existing API-Football pipeline already does.

### Gaps
- TheSportsDB: I recall player records carrying `dateBorn`, `strNationality`, `idWikidata`, `idTransferMkt` and `idAPIfootball`. If right, it would be the only provider here with cross-reference ids, including one to API-Football. This is from memory and was not confirmed today; one free `lookupplayer.php` call would confirm it.
- Goalserve and LiveScore-API player fields were not found on public pages.

## Appearances and goals per player per club or season

### Takeaway
Available, but shallow in time: BallDontLie from 2010 (per match, top tier only), Goalserve from 2016, Sportmonks from an unstated season. No provider documents per-club career totals for older players.

### Cited Findings
- BallDontLie EPL: `player_match_stats` returns per-match rows with `appearances`, `goals`, `assists`, `minutes_played`; it needs the GOAT tier. Match lineups need ALL-STAR. Data runs "from 2010-current". No season-aggregate endpoint is documented. — [BallDontLie EPL docs](https://epl.balldontlie.io/)
- Goalserve: "Player statistics history since 2016". — [Goalserve feed description](https://www.goalserve.com/en/sport-data-feeds/soccer-api/description/5)
- Sportmonks: player, lineup and coach statistics are in every plan for covered leagues. — [Sportmonks data features per league](https://docs.sportmonks.com/v3/tutorials-and-guides/tutorials/data-features-per-league). For older periods, statistics "beyond goals and appearances are often unavailable". — [Sportmonks historical data glossary](https://www.sportmonks.com/glossary/historical-football-data)
- football-data.org: lineups, substitutions and goal scorers start at the €29 "Free + Deep Data" plan; the free plan has none. — [football-data.org pricing](https://www.football-data.org/pricing)
- Soccersapi: release notes announced per-player statistics on match lineups, but the spec notes "verification on 2026-09-04 returned no extra data". — [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- TheSportsDB: no per-season appearance or goal endpoint appears in the documented player lookups. — [TheSportsDB documentation](https://www.thesportsdb.com/documentation)

### Inferences
- Sportmonks' wording implies goals and appearances do exist for its older seasons, back to 2000 at the earliest, but it gives no season-by-season guarantee.
- For BallDontLie, season totals would have to be summed from per-match rows.

### Gaps
- The first season with per-player appearance counts on Sportmonks, per league, is unpublished.
- Whether football-data.org's Deep Data lineups reach back more than a few seasons is not stated.

## Pricing, single-month purchase, free tier or trial, and rate limits

### Takeaway
Everything here can be bought for one month. The cheapest routes to historical player data are BallDontLie (free tier includes rosters; $9.99 a month per league for lineups), TheSportsDB ($9 a month) and Sportmonks (€29 a month plus a one-time historical add-on "from €29").

### Cited Findings
- Sportmonks: Starter €29/month (€24 billed yearly), 5 leagues, "2,000 API calls per entity per hour". Growth €99, 30 leagues, 2,500. Pro €249, 120 leagues, 3,000. Enterprise is custom with "Historical data included". Prices are shown in EUR only. "Month to month, cancel any month". "14 day free trial", one per customer. — [Sportmonks pricing](https://www.sportmonks.com/football-api/plans-pricing/)
- Sportmonks: "Historical data older than three seasons is available as a one-time add-on for Starter, Growth, and Pro plans." The add-on is listed from €29 as a one-time fee. "The Free plan covers the Danish Superliga and Scottish Premiership only." "A billing period lasts 1 month and is paid upfront." — [Sportmonks FAQ](https://www.sportmonks.com/faq/)
- football-data.org: Free €0 (12 competitions, 10 calls/minute, no squads or lineups). Free + Deep Data €29 (12 competitions, 30 calls/minute, adds lineups, scorers, bookings, squads). Standard €49 (30 competitions, 60/minute). Advanced €99 (50, 100/minute). Pro €199 (100, 120/minute). "VAT charges may apply". — [football-data.org pricing](https://www.football-data.org/pricing)
- football-data.org: subscriptions are changed or cancelled by email to (address on their website), with no refunds for part months. (Search-engine summary of the terms, dated 1 June 2018.) — [football-data.org terms](https://api.football-data.org/register)
- TheSportsDB: Free $0, "30 requests per minute", "Most queries limited". Single Developer $9/month, "100 requests per minute". Small Business $20/month, "120 requests per minute", "No limit on returned data", "Private API Key". Monthly, annual and lifetime billing exist. — [TheSportsDB pricing](https://www.thesportsdb.com/pricing)
- Goalserve (1 month / 6 months / 12 months): Fixtures/Results $150 / $600 / $1000. Live Game Stats, which lists "Soccer Historical stats", $200 / $900 / $1500. Full Stats Package (no odds) $300 / $1500 / $2500. Full Soccer Package $550 / $2550 / $3100. Free 30-day trial. — [Goalserve prices](https://www.goalserve.com/en/sport-data-feeds/soccer-api/prices)
- Soccersapi: "7-day free trial, 50% off your first month". Plan prices could not be read from the page. A docs example shows a plan named "Soccer API 50" with `requests_left: 2950`. — [Soccersapi pricing](https://soccersapi.com/pricing); [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- LiveScore-API: Trial €0 for 14 days, 1,500 requests/day. Starter €11/month, 14,500 requests/day. Professional €26, 50,000. Premium €69, 75,000. Commentary €190, 100,000. — [live-score-api prices](https://live-score-api.com/prices)
- BallDontLie: Free $0, 5 requests/minute. ALL-STAR $9.99/month per league, 60/minute. GOAT $39.99/month per league, 600/minute. All-Access $299.99/month for 20+ leagues. "ALL-STAR and GOAT pricing is per league." Annual billing saves 20%. — [balldontlie.io](https://www.balldontlie.io/)
- BallDontLie EPL free tier includes Teams, Rosters, Players and Standings. "One trial per league per account." — [BallDontLie EPL docs](https://epl.balldontlie.io/)
- Soccerdata API: Free 75 requests/day, Basic $14 (25,000/day), Plus $29 (150,000/day), Pro $79 (500,000/day). Closing 1 January 2027. — [soccerdataapi.com](https://soccerdataapi.com/)
- APIFootball.com: Free, "180 API calls per hour & endpoint". European $21/month (60+ leagues), Worldwide $42 (800+ leagues), Premium $63; paid plans have a 15-day trial and "1000 API calls per hour & endpoint" (unlimited on Premium). — [apifootball.com](https://apifootball.com/)
- API-Football, for comparison (vendor blog, about June 2026): Free 100 requests/day; Pro $19/month, 7,500/day; Ultra $29, 75,000; Mega $39, 150,000; prepaid, no auto-renewal. — [Highlightly blog](https://highlightly.net/blogs/best-football-apis-in-2026)

### Inferences
- One month of BallDontLie GOAT for the EPL ($39.99) would allow a full pull of 2010-onward lineups and per-match stats at 600 requests/minute. All five leagues for one month would be about $200, or $299.99 for All-Access.
- Sportmonks for the five big leagues fits the Starter plan exactly (5 leagues): about €29 plus the add-on for one month. The add-on is priced "from" €29, so the real figure for five leagues is unknown until checkout.
- Goalserve costs ten times the others and its history starts in 2016. It is poor value for this use.

### Gaps
- The Sportmonks historical add-on's exact price for the five leagues, and what "older than three seasons" unlocks, are not published.
- Soccersapi and TheStatsAPI plan prices were not readable.
- Which Goalserve package carries player profiles and transfer history is not stated.
- No GBP prices are published by any provider; all are EUR or USD.

## Licence terms: permanent storage, use in a commercial quiz app, retention after cancelling, attribution

### Takeaway
BallDontLie is the only provider whose published terms plainly allow all four things the trivia game needs. Sportmonks' published terms forbid storage and commercial use without written consent. football-data.org and TheSportsDB require attribution and their storage and retention position is unclear.

### Cited Findings
- BallDontLie (terms last updated 20 October 2026), Section 6: permitted acts include "copying, caching, storing, archiving, modifying, combining, analyzing,"; "Permitted uses include free or paid apps,"; "No attribution, case-by-case review, written confirmation, separate commercial license from us," is needed; "You may retain and continue using that Data" ... "after your subscription or access ends". The one restriction: "You may not use Data to build or operate a sports-data API or equivalent data feed". — [BallDontLie terms](https://www.balldontlie.io/terms)
- BallDontLie caveats: "We do not claim ownership over underlying sports facts, team or player names, logos, or league trademarks," and "The permission we give applies only to rights we can grant and is not legal clearance from any third party." On accuracy: "Data may not match official league statistics or final records." — [BallDontLie terms](https://www.balldontlie.io/terms)
- Sportmonks, Article 6.2: "Reproduction, transfer, distribution, or storage of Sportmonks' services or data is prohibited" without prior written consent. Article 6.3 limits use to "personal and non-commercial purposes". Article 5.4: "Reselling the data without Sportmonks' prior consent is prohibited." Article 5.6: data "may only be used by the User for a single domain." The terms contain no attribution clause and no clause requiring deletion after termination. No last-updated date is shown. — [Sportmonks terms of service](https://www.sportmonks.com/terms-of-service/)
- football-data.org (terms dated 1 June 2018; search-engine summary, page not directly readable): Section 7.1, "You agree to include the following attribution to Football-Data in your app or website", with wording like "Football data provided by the Football-Data.org API". Cancellation "causes the automatic deletion of the Customer's Account, along with all corresponding stored and indexed data." — [football-data.org terms](https://api.football-data.org/register)
- football-data.org, vendor-blog claim: "Not licensed for commercial use". — [iSports blog, 5 March 2026](https://www.isportsapi.com/en/blog/others-2271-top-10-historical-football-data-apis-(2026)-for-ai,-analytics-&-betting.html)
- TheSportsDB (third-party summary dated 5 November 2026, since the official terms page was down): "On the free plan you cannot publish apps to an app store."; paid subscribers must name TheSportsDB as their data source; "You also cannot resell the API." The summary does not cover storing data. — [sportsapis.dev on TheSportsDB](https://sportsapis.dev/apis/thesportsdb)
- SportsDataIO (quote-only): "Commercial licenses permit ingesting, caching, and storing API responses on your own infrastructure." "It is possible to retain data after your license expires." "Attribution is a standard requirement of commercial licenses." — [SportsDataIO data rights help](https://sportsdata.io/help/data-rights-and-licensing-questions)
- TheStatsAPI (terms last updated 1 April 2026): users may not "Cache or store the data beyond what is reasonably necessary to operate your application"; on termination "your right to access the Service and use the data ends immediately." — [TheStatsAPI terms](https://www.thestatsapi.com/terms)

### Inferences
- Sportmonks' "personal and non-commercial" clause sits oddly beside a product sold to businesses, and may be meant for website materials. As written, though, a stored database behind a commercial app needs Sportmonks' written consent. Ask by email before paying.
- football-data.org's "automatic deletion" most likely means the customer's account data held by football-data.org, not the customer's own copy. That reading is mine; the clause was not read in full.
- Facts such as "player X played for club Y" are not themselves protected by copyright in most places, but a contract can still restrict what a subscriber does with data taken from the API, and in the UK and EU a database right can apply to substantial extraction. The terms above are therefore the real constraint. This is not legal advice.
- TheStatsAPI's terms rule it out for a build-once, keep-forever question bank.

### Gaps
- Terms for Goalserve, Soccersapi, LiveScore-API, APIFootball.com, StatPal and Highlightly were not read.
- TheSportsDB's official wording on storage and on retention after a subscription ends is unknown (page down; search results say it was last updated 01/07/2025).
- football-data.org's current terms may have changed since the 2018 text.

## API-Football: earliest paid season for Premier League /players, and terms on keeping data after cancelling

### Takeaway
Neither answer could be confirmed from API-Football's own pages, which block automated reading. Secondary evidence says paid plans unlock all seasons the API holds, with the Premier League season list reaching back to about 2008-2010, but a coverage flag is not a promise of data. The fastest proof is one call with the existing key.

### Cited Findings
- api-football.com/coverage, /terms, /pricing and /documentation-v3 and api-sports.io/terms all returned HTTP 403 to direct fetches on 4 December 2026. The findings below are from search-engine summaries of those pages. — [API-Football coverage](https://www.api-football.com/coverage)
- Free access covers seasons "from Year-4 through Year-2", and paid plans differ "purely about volume and historical range, not features". — [API-Football beginner's guide](https://www.api-football.com/news/post/how-to-get-started-with-api-football-the-complete-beginners-guide)
- The documentation's sample `leagues/seasons` response includes 2008 and 2010; its `players/seasons` sample lists years back to 1966. The docs say available seasons can be found "by using the endpoint players/seasons". These are samples of the endpoint shape, not a Premier League statement. — [API-Football documentation v3](https://www.api-football.com/documentation-v3)
- The documentation notes that a coverage value set to true "does not guarantee that the corresponding data will be available for every fixture". — [API-Football documentation v3](https://www.api-football.com/documentation-v3)
- Terms: data is "fed automatically by different feeds and also by human beings and may contain various types of errors", and incorrect or missing data "does not constitute a valid reason for a full or partial refund". No cancellation or refund is possible "regardless of the duration of the subscription (1, 3, 6, or 12 months)". The indexed copy of this page was about 622 days old. — [API-Football terms](https://www.api-football.com/terms)
- API-Sports terms: for dashboard subscriptions, "once the defined period has expired, your access to the API will be switched to the free plan". — [API-Sports terms](https://api-sports.io/terms)
- Pricing page: each plan is prepaid for the chosen duration with no auto-renewal. — [API-Football pricing](https://www.api-football.com/pricing)
- Vendor-blog estimate of depth: "Historical coverage (10–15 years) across 1,100+ leagues", with the limitation "ID normalization needed for cross-season datasets". — [iSports blog, 5 March 2026](https://www.isportsapi.com/en/blog/others-2271-top-10-historical-football-data-apis-(2026)-for-ai,-analytics-&-betting.html)

### Inferences
- A one-month Pro plan (about $19, prepaid, no renewal) is a cheap way to pull every season API-Football has, since plans differ in volume and range, not features.
- To answer the question for certain, call `/leagues?id=39` and read each season's `coverage.players` flag, and call `/players/seasons`. The league list is reference data and should work on the free key already in use.

### Gaps
- The earliest Premier League season with real `/players` rows on a paid plan is not confirmed. My recollection is that league 39 lists seasons from 2010; treat that as unverified.
- No clause on storing data, or on keeping it after a subscription ends, was found in anything I could read. The search summaries of the terms did not surface one either way. Read https://www.api-football.com/terms in a browser, or ask their support, before building a permanent store.
- Whether the `/transfers` and `/coachs` endpoints are season-limited on the free plan was not established.

## Reputation for data quality, especially older data

### Takeaway
I found no independent developer discussion (Reddit, GitHub issues) of any of these providers' historical data. What exists is vendor blogs and the providers' own disclaimers, all pointing the same way: older seasons are thinner, ids are not always stable, and coverage claims need testing.

### Cited Findings
- Four targeted searches for Reddit and GitHub discussion of API-Football or Sportmonks historical data returned no relevant threads. The only community item was a RapidAPI discussion reporting that a player's transfer lookup "returns 500 error" for some players (older thread). — [RapidAPI API-Football discussion](https://rapidapi.com/api-sports/api/api-football/discussions/36642)
- Vendor blog on Sportmonks: the headline league count "is not the same as clean historical coverage"; buyers should test old seasons, promoted and relegated teams, player ids and stat availability. On API-Football: provider ids may behave differently across contexts, so use composite keys. — [TheStatsAPI blog, 8 June 2026](https://thestatsapi.com/blog/best-historical-football-data-apis)
- Vendor blog on TheSportsDB: "Crowd-sourced data works for hobby projects but introduces reliability concerns for production use." On API-Football: quality "can also vary outside the top European leagues." — [Highlightly blog, about June 2026](https://highlightly.net/blogs/best-football-apis-in-2026)
- TheSportsDB is crowd-sourced, with editors and users adding teams, players and events. — [sportsapis.dev on TheSportsDB, 5 November 2026](https://sportsapis.dev/apis/thesportsdb)
- Sportmonks' own terms: data is provided "as is" with no guarantee of accuracy or completeness, and Sportmonks may modify or remove data at any time without notice (Articles 5.3, 5.8). — [Sportmonks terms of service](https://www.sportmonks.com/terms-of-service/)
- Soccersapi's own documentation example gives coach Hans-Dieter Flick a `birthday` of '2065-02-24' (he was born in 1965), and its transfer examples include null dates and null player ids. — [Soccersapi OpenAPI spec](https://docs.soccersapi.com/openapi.yaml)
- BallDontLie: "we do not guarantee its origin, official status, accuracy, completeness, consistency, reliability". — [BallDontLie terms](https://www.balldontlie.io/terms)

### Inferences
- A date error in Soccersapi's own showcase example suggests weak validation on biographical fields, which matters because name plus date of birth is the matching key.
- The lack of independent reviews means any provider chosen should be sampled against a known reference (say 50 players across eras) before its data is trusted for questions.
- Taken together: these APIs suit facts from about 2010 onward (2000 at best with Sportmonks). The historical trivia examples, such as a full list of Manchester United managers or pre-2005 careers, are outside what any of them documents.

### Gaps
- No independent error-rate figures exist for any provider's older data.
- r/footballdata and similar forums could not be searched directly; the search tool returned no Reddit results for any query.
- BallDontLie's soccer APIs are new enough that I found no third-party review of them at all.
