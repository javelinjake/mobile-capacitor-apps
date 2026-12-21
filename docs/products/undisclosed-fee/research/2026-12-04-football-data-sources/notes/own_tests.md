# First-hand tests by the project (4 December 2026)

These are results of real API calls made by the project team, not web research. Treat them as verified.

## API-Football (api-sports.io), free plan, 23 requests used

- `/leagues?id=39` (Premier League) lists seasons **2010 to 2026 only** (17 seasons). The `players` coverage flag is
  true from 2010; `statistics_players` from 2014; lineups and events from 2010. So no plan, free or paid, reaches the
  2000s or 1990s for the Premier League. This settles the "how far back do paid plans go" question.
- Free plan: seasons 2022 to 2024 only; at most 3 pages per list (Man Utd 2023 has 4 pages of players, so one page was
  not loaded); 100 requests a day, 10 a minute. A request for season 1995 was refused with "Free plans do not have
  access to this season, try from 2022 to 2024."
- Man Utd 2023 squad (the 3 pages allowed): 46 people. After fixes to our connector, 34 matched people already in our
  Wikidata-derived data automatically by name/alias plus identical birth date; 8 were genuinely new (academy players
  Wikidata lacks, e.g. Omari Forson, Will Fish); 3 correctly went to human review (Erik ten Hag's birth date differs
  by one day from Wikidata's; a different Rhys Bennett; a coach record with no birth date); 1 was a duplicate coach
  record. Every player came with a birth date and appearances.
- `/coachs?team=` for Man Utd, Arsenal, Liverpool, Everton and Spurs returned only 2 to 4 people per club, all current
  or recent, with assistants and caretakers mixed in and no role field, one person duplicated, and several with no
  birth date. Our Wikidata-derived data has 23 to 48 manager spells per club for the same clubs.
- `/coachs?search=Atkinson` returned nothing; `search=Sexton` returned only a youth coach born 1992. So Ron Atkinson
  and Dave Sexton are absent.
- Data quirks: legal names in firstname/lastname ("Jacob Harry" "Maguire") with a short display name ("H. Maguire");
  one country appears under two names ("Czech Republic" and "Czechia"); servers disagree on the day's remaining
  request count.

## TheSportsDB, public test key "123" (free), 6 requests

- `searchplayers.php?p=Dwight Yorke`: found, born 1971-11-03, status Retired. The record returned no Wikidata or
  Transfermarkt id fields with values.
- `lookupformerteams.php` for Yorke: Manchester United 1998-2002, Blackburn 2002-2004, Sydney FC 2005-2006, Sunderland
  2006-2009, Trinidad and Tobago 1988-2009. **Aston Villa (1989-1998) and Birmingham City (2004-2005) are missing**, so
  career histories are incomplete even for a famous player. Years only, no appearances.
- `lookuphonours.php` for Yorke: returned honours with season and team (Premier League 1998-99, 1999-2000, 2000-01 and
  FA Cup 1998-99 with Manchester United; Championship 2006-07 with Sunderland).
- `searchplayers.php?p=Ron Atkinson`: no result.
- The old free key "3" is disabled; the test key is now "123".

## What our existing Wikidata-derived data holds (for comparison)

- About 57,800 people, 1,144 clubs, 145,000 facts (playing spells, national team spells, manager spells), loaded from
  Wikidata's SPARQL endpoint under CC0. 449 approved questions.
- Known weak spots: manager tenures are patchy (Ron Atkinson is recorded only at Aston Villa, Dave Sexton only at
  Chelsea; neither at Manchester United); appearances often missing; one corrupted label ("Andrcu Onana"); 362 women
  players had spells recorded against men's clubs (now filtered out); 10 older award winners (e.g. Lev Yashin, Josef
  Masopust) were not loaded because they never played for a club in scope.
