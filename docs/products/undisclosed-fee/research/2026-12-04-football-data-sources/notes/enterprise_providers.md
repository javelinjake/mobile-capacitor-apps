# Enterprise football data providers as fact sources for an indie trivia game (as of 4 December 2026)

Notes on method and confidence:
- Researched 4 December 2026. Anything older is dated inline.
- Several primary pages returned HTTP 403 to automated fetching (statsperform.com FAQ, pricing article and FDC terms; scl.org; cms-lawnow.com). Where a claim rests on a search-result snippet of such a page and not on a full read, it is tagged **(snippet only)**.
- Nothing here is legal advice. The Football DataCo section summarises judgments and the body's own published statements; it does not tell the studio what it may do.
- No provider in scope publishes a price list. Every price below is either a third-party listing or a contract-term figure, and is labelled as such.

## 1. Is any enterprise-grade provider realistically reachable for a one-person UK studio?

### Takeaway
Only Sportradar has a true self-serve door (a free 30-day, 1,000-call, non-commercial evaluation key), and it leads to a sales contract, not to a usable indie tier; every other enterprise provider is "contact sales" with no published price. More important for this game: none of the enterprise API products found documents player-career, squad or manager history reaching the 1990s or earlier, so even if reachable they would not supply the history the game needs.

### Cited Findings
- Sportradar's trial is the only documented self-serve route found among the enterprise providers: 30 days, 1,000 requests per rolling 30 days, 1 query per second — [Sportradar account maintenance](https://developer.sportradar.com/football/docs/ig-account-maintenance); [Sportradar getting started](https://developer.sportradar.com/getting-started/docs/your-account)
- Sportradar's trial is contractually non-commercial: "Customer is not authorized, and agrees not to, use the Products in connection with any commercial use", use is "solely for purposes of internally evaluating the Products" (s.3.1), and Sportradar may end it "at any time without notice, for any reason or for no reason" (s.3.3). Terms last updated 13 November 2026 — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Stats Perform says its products are tailored to "large and small enterprise-level clients", that it works with startups and smaller organisations, and that quotes come via sales; no price list **(snippet only; page returned 403)** — [Stats Perform pricing and licensing FAQ](https://www.statsperform.com/faqs/stats-perform-faqs-pricing-licensing/)
- Enetpulse: a marketplace listing gives a starting price of EUR 1,000 per month (third-party listing, not Enetpulse's own page; **snippet only**) — [Datarade Enetpulse listing](https://datarade.ai/data-products/live-score-statistics-data-from-30-sports-enetpulse)
- Data Sports Group: no fixed prices; pricing "is variable and depends on several factors, including the specific sports you select, the number of competitions you require, and your choice of data pack" **(snippet only)** — [Data Sports Group](https://datasportsgroup.com/products-api/)
- Wyscout (Hudl): pricing tiers are listed as "Contact Us For Pricing" / "Request a quote" **(snippet only)** — [Hudl Wyscout pricing](https://www.hudl.com/en_gb/products/wyscout/pricing)
- A worked example of how exposed a small licensee is: Stats Perform terminated Sports Reference's (FBref) access to Opta feeds, and FBref removed its advanced statistics on 20 January 2026. Stats Perform told The Athletic FBref had violated the agreement; Sports Reference denies this but complied, saying "any effort to retain access to this advanced data would have been costly and uncertain". Basic results, tables and scoring stats remained — [Awful Announcing](https://awfulannouncing.com/soccer/sports-reference-pulls-advanced-data-agreement-violation-dispute.html); [The IX Sports](https://www.theixsports.com/the-ix-soccer/fbrefs-loss-advanced-stats-womens-soccer-data-accessibility/)

### Inferences
- "Reachable" has two tests and the enterprise tier fails both for this product. Commercially: no self-serve paid plan, sales-led contracts, the one visible floor price is about EUR 12,000 a year (Enetpulse via Datarade) and that is for a live-score product. Substantively: these companies sell live and recent-season data; their documented history (Sportradar from 2007 at best, Enetpulse from 2000, Wyscout from 2014-15, Opta's published Premier League metrics from 1996-97) does not cover "1990s and earlier" career spells, squads or managers.
- The Sportradar trial is useful for exactly one thing: inspecting the shape and depth of the Soccer API's player-profile and squad feeds for free before deciding not to buy. Its terms rule out shipping anything built from it.
- If a mid-size, well-established US site (Sports Reference) can lose an Opta feed and be forced to strip the data, a one-person studio should assume any enterprise licence is revocable and that facts obtained under it cannot safely stay in a shipped app after the licence ends.

### Gaps
- No direct quote was obtained from any provider's sales team; "not reachable" is inferred from the absence of self-serve plans and from public floor prices, not from a refusal.
- Whether Stats Perform has a named startup programme (as opposed to saying it "works with startups") was not found.

## 2. Historical depth per provider (career spells, squads, appearances, manager tenures)

### Takeaway
No enterprise provider documents player-level history before the mid-1990s in a form a licensee can buy off the shelf; documented floors are 1996-97 (Opta published Premier League metrics), 2000 (Enetpulse), 2007 (Sportradar, best case) and 2014-15 (Wyscout). Claims of deeper archives (Stats Perform "dating back to the 1800s", Gracenote "historical results and records") are marketing-level statements that do not specify football, player-level granularity, or how the archive is licensed.

### Cited Findings

**Stats Perform / Opta**
- "Published Opta metrics for the Premier League date back to the 1996-97 season" (knowledge-base page, last updated June 2026). The page describes player-level event data ("all on-ball and off-ball moments of each player") and Opta Search with "detailed player, team and manager statistics explorable across matches, seasons and competitions", but gives no earliest season for other leagues — [Stats Perform coverage and data rights](https://developers.statsperform.com/coverage-and-data-rights)
- Stats Perform's FAQ claims "deep historical stats from play-by-play to highly detailed season and career data for hundreds of thousands of games, across multiple sports, dating back to the 1800s"; this is across all sports and gives no football-specific start date **(snippet only; page returned 403)** — [Stats Perform pricing and licensing FAQ](https://www.statsperform.com/faqs/stats-perform-faqs-pricing-licensing/)
- A separate Stats Perform knowledge-base page says historical coverage reaches "back to the earliest organized records of each sport", again without a football date **(snippet only)** — [Stats Perform historical data page](https://developers.statsperform.com/historical-sports-data-for-pricing-models)
- Football DataCo's media-partner page describes Opta's data as "collected, analysed, databased and supplied" and refers to editorial teams using "this archive, as well as live data" — [Football DataCo media data partner](https://football-dataco.com/data-partners-media)

**Sportradar**
- "The Soccer API provides data for the current season plus the two previous seasons for each competition"; "data can extend as far back as 2007, depending on the competition and coverage level". Historical feeds listed include Player Profile, Season Lineups, Season Transfers, Season Players and Season Competitor Players. Manager history is not mentioned. "Certain stats are unavailable in past years or versions" — [Sportradar soccer historical data guide](https://developer.sportradar.com/soccer/docs/soccer-ig-historical-data)
- The Soccer Extended Player Profile covers "current and historical team membership info"; the Extended Seasons feed returns a maximum of three seasons per competition **(snippet only)** — [Sportradar Soccer Extended player profile](https://developer.sportradar.com/soccer/reference/soccer-extended-player-profile); [Sportradar Soccer Extended overview](https://developer.sportradar.com/soccer/reference/soccer-extended-overview)
- Sportradar's contract vocabulary caps history even on paid plans: "Core History" is "the current season and the prior two (2) years of historical data"; "Expanded History" is "the current season and the prior twenty-five (25) years of historical data" (ss.1.6, 1.12; terms updated 13 November 2026) — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Per-competition, per-season depth is published only through an interactive Coverage Matrix — [Sportradar soccer coverage tiers](https://developer.sportradar.com/soccer/docs/soccer-ig-data-coverage-tiers)

**Enetpulse**
- Lists 20 years of historical coverage and says it has covered football since 2000; its Premier League API page mentions "full historical season data and player stats"; it sells a Football Transfer Center feed of confirmed transfers and rumours. No statement found that player career histories reach a given year **(snippet only)** — [Datarade Enetpulse listing](https://datarade.ai/data-products/live-score-statistics-data-from-30-sports-enetpulse); [Enetpulse Premier League API](https://enetpulse.com/premier-league-api/); [Enetpulse Football Transfer Center](https://enetpulse.com/football-transfer-center/)

**Data Sports Group (DSG)**
- Soccer coverage page lists "player career stats" and "historical data per season" as an add-on, across "all international & domestic leagues & cups worldwide"; no earliest year is published **(snippet only)** — [DSG soccer coverage](https://datasportsgroup.com/coverage/soccer/)

**Gracenote (Nielsen) Sports**
- Gracenote describes a "vast, in-depth and continuously updated database" that "includes historical results and records for sports around the world"; Global Sports Data covers 70 sports and about 300,000 matches a year; a Nielsen write-up says its European team creates live data for more than 700 football matches each weekend. No football start year or player-level statement found **(snippet only)** — [Gracenote sports data](https://gracenote.com/products/sports-data); [Nielsen Global Sports Data](https://www.nielsen.com/solutions/content-metadata/global-sports-services/)

**Wyscout / Hudl**
- One Wyscout page says historical data sets start from season 2014-15; another says "up to five years of historical data". The two may describe different products **(snippet only)** — [Wyscout data feeds](https://footballdata.wyscout.com/); [Hudl Wyscout football API](https://www.hudl.com/en_gb/products/wyscout/football-api)

**PA Media / Press Association**
- PA sells sport data via push and RESTful APIs (a Sport API covering 30+ sports), live fixtures, results, standings and in-play statistics plus "non-live data"; PA Betting Services runs a Football Data API used by bet365. No public statement of archive depth or historical player-record licensing found **(snippet only)** — [PA Sport](https://www.pressassociation.com/sport); [PA Betting Services / bet365](https://pamediagroup.com/pa-betting-services-expands-partnership-with-bet365-with-new-international-football-data/)
- PA was Football DataCo's subcontractor operating the "Football Live" matchday database at the centre of the Sportradar / Stan James litigation — [Football Dataco v Stan James, 2013 EWCA Civ 27](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27)

**Genius Sports**
- Genius Sports is Football DataCo's "exclusive partner to collect and distribute Official Data for the Betting and Gaming markets". Nothing found on a historical or media product relevant to trivia — [Football DataCo betting data licence requirements](https://football-dataco.com/betting-data-licence-requirements)

**Adjacent mid-tier reference points (not enterprise, included for calibration)**
- SportsDataIO: historical stats back to 2015 for most leagues, with extended coverage for the EPL from 1992-93 **(snippet only)** — [SportsDataIO soccer confirmed coverage](https://sportsdata.io/soccer-confirmed-coverage)
- Goalserve lists player statistics history from 2016 plus career injury and transfer histories; Sportmonks offers up to 14 years of history on its enterprise plan **(snippet only)** — [Goalserve soccer API](https://www.goalserve.com/sport-data-feeds/soccer-api/description/5); [Sportmonks enterprise plan](https://sportmonks.com/football-api/enterprise-plan)

### Inferences
- The enterprise data industry was built on live collection for betting and media from the late 1990s onward. Its commercially packaged history therefore starts roughly when each company began collecting (Opta 1996-97, Enetpulse 2000, Sportradar feeds 2007). Pre-1992 English league line-ups, career spells and manager tenures are the territory of reference works and volunteer archives (RSSSF, ENFA-style databases, Wikipedia/Wikidata, Transfermarkt, worldfootball.net), not of these feeds.
- Even where a provider holds older material internally (Stats Perform's "1800s" claim, Gracenote's records database), it is not documented as a football player-career or squad dataset, so its usefulness for "who played for which club and when in 1978" cannot be assumed.
- Sportradar's best paid tier ("Expanded History", current plus 25 seasons) reaches at most to about 2001 as of the 2026-27 season, and the Soccer API docs say 2007 in practice. This is structurally short of the game's requirement.
- Manager tenures are the weakest area: no enterprise page reviewed documents a manager-history feed at all (Opta Search mentions manager statistics; Sportradar's historical guide does not mention managers).

### Gaps
- Gracenote: no source found for football-specific historical depth. The widely repeated belief that Gracenote's archive (via its Infostrada Sports acquisition) includes deep Olympic and World Cup records could not be confirmed from any page retrieved in this session.
- SciSports: no information retrieved on data API, history or pricing. (Background knowledge, unverified here: SciSports is an analytics company building on third-party event data and is unlikely to be a source of historical career facts.)
- Soccerway / Perform feeds: nothing retrieved. (Background knowledge, unverified here: Soccerway is a Stats Perform consumer property and its data is sold through Stats Perform's Opta feeds, not separately.)
- Stats Perform: the real earliest season for player-level career/squad data per league (as opposed to "published metrics from 1996-97") is not public; it needs a sales conversation.
- Sportradar: the Coverage Matrix was not opened, so the exact earliest season for the Premier League, EFL, top European leagues and World Cups in the Soccer API is unconfirmed beyond "as far back as 2007".
- International tournaments: no enterprise provider page reviewed states how far back World Cup or Euros squad lists go.

## 3. Self-serve, trial, startup or indie routes

### Takeaway
Sportradar's developer portal trial is the only documented self-serve route: free, 30 days, 1,000 calls per rolling 30 days, 1 request per second, real data, strictly internal evaluation. No published startup programme, indie tier or reseller route for Opta/Stats Perform, Gracenote, Genius, PA, Enetpulse, DSG or Wyscout was found.

### Cited Findings
- Sportradar trials last 30 days; calls to that product's endpoints stop returning data when the trial ends; quota is 1,000 requests per rolling 30 days at 1 QPS **(snippet only)** — [Sportradar getting started](https://developer.sportradar.com/getting-started/docs/your-account); [Sportradar account maintenance](https://developer.sportradar.com/football/docs/ig-account-maintenance)
- Conflicting older wording on Sportradar's own site: the golf FAQ says trial keys "last for 90 days" and each is specific to one sport, with 1,000 total calls over a rolling 30 days **(snippet only)** — [Sportradar golf FAQ](https://developer.sportradar.com/golf/v2/docs/faqs)
- Sportradar says trial access gives the same real-world data as production with rare exceptions, at lower rate limits **(snippet only)** — [Sportradar getting started](https://developer.sportradar.com/getting-started/docs/your-account)
- Trial legal terms: "Free Trial" means "non-commercial use of the Service" "for internal testing and evaluation purposes only" (s.1.14); no fees for a trial (s.4.1); either party may terminate at any time (s.7.2); Sportradar's liability on a trial is capped at USD 100 (s.12.2); the trial period is "as specified to Customer", not fixed in the terms (s.1.23) — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Soccer historical feeds are addressable on trial keys (documentation examples use the `soccer/trial/v4/en` path), and historical stats sit inside the standard Soccer API with "no separate API or add-on package at this time" — [Sportradar soccer historical data guide](https://developer.sportradar.com/soccer/docs/soccer-ig-historical-data)
- Stats Perform: says it works with startups and smaller organisations; an example is Solio Analytics, a startup with a multi-year deal for Opta feeds, terms undisclosed **(snippet only)** — [Stats Perform pricing and licensing FAQ](https://www.statsperform.com/faqs/stats-perform-faqs-pricing-licensing/)
- Enetpulse, DSG and Wyscout all route to custom quotes; a third-party API directory labels DSG "freemium", which is an aggregator's label and not DSG's own statement **(snippet only)** — [Datarade Enetpulse profile](https://datarade.ai/data-providers/enetpulse/profile); [DSG products](https://datasportsgroup.com/products-api/); [Hudl Wyscout pricing](https://www.hudl.com/en_gb/products/wyscout/pricing)

### Inferences
- With 1,000 calls and one sport per key, a Sportradar trial cannot be used to harvest a meaningful dataset even if the terms allowed it, and the terms do not allow it (non-commercial, destroy on termination).
- "Opta via third-party resellers" was not substantiated. The realistic indirect routes to Opta-derived facts are consumer sites that license Opta (and are themselves bound not to sublicense), which is not a licensing route for a game.

### Gaps
- No evidence found of an Opta reseller selling historical football data to small developers.
- Whether Sportradar's 30-day trial can be renewed or extended on request is not documented on the pages read.
- Gracenote, Genius Sports, PA Media and SciSports: no trial or sandbox documentation found.

## 4. Public or credibly reported price points

### Takeaway
There are almost no public prices. The firmest numbers are contract mechanics in Sportradar's terms (USD 100 per 1,000 overage calls, annual uplift of the greater of CPI or 5%) and a third-party listing of Enetpulse from EUR 1,000 per month; everything else is "contact sales" or unsourced blog estimates.

### Cited Findings
- Sportradar (terms updated 13 November 2026): recurring fees under an Order Form are non-refundable (s.4.1); payments in US dollars with 1.5% per month late fee (s.4.2); Sportradar may raise all fees annually by the greater of the CPI average or 5% (s.4.2); overage for non-real-time subscriptions is the lesser of the next tier's price difference or "$100.00 per 1,000 API calls" (s.4.5); fees are payable "regardless of whether the service is utilized, integrated or otherwise" (s.4.6); post-term service may carry "a holdover premium of 25%" (s.4.8). No base subscription price is published — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Enetpulse: "pricing starts at EUR 1,000 per month", with a 10% discount via the marketplace. Source is the Datarade marketplace listing, undated; treat as indicative **(snippet only)** — [Datarade Enetpulse listing](https://datarade.ai/data-products/live-score-statistics-data-from-30-sports-enetpulse)
- A third-party comparison blog states enterprise football data "typically exceed[s] EUR 50,000 per year for multi-league access". This is an unsourced estimate from a vendor-adjacent blog, undated; treat as an ESTIMATE of low reliability **(snippet only)** — [footballanalytics.ai provider comparison](https://footballanalytics.ai/european-football-technology/best-european-football-data-providers)
- Stats Perform publishes an article titled "How Much Does Sport Data Cost?" but it could not be read (403); from search snippets it explains price drivers and routes to sales, with no figures — [Stats Perform cost article](https://www.statsperform.com/insights/how-much-does-sport-data-cost/)
- Wyscout API: an anecdotal forum comment that the cost "will be too high for most" small plugin customers; no figure **(snippet only)** — [AnWP support forum](https://support.anwp.pro/communities/1/topics/3643-wyscout)
- Historic Football DataCo fixture-licence price: Wikipedia's article still lists a "standard fee of GBP 266 plus VAT per English club" for fixture lists. This scheme ended in 2012 (see section 6); the figure is obsolete and of historical interest only **(snippet only)** — [Wikipedia: Football DataCo](https://en.wikipedia.org/wiki/Football_DataCo)
- For calibration against the mid-tier: Sportmonks sells historical seasons as an add-on with a one-time fee "starting at EUR 29" **(snippet only)** — [Sportmonks pricing blog](https://www.sportmonks.com/blogs/introducing-our-new-pricing-setup/)

### Inferences
- The only defensible floor for "enterprise" is about EUR 12,000 per year (Enetpulse's listed minimum times twelve), and Enetpulse is the cheapest-positioned of the group. Opta, Sportradar and Gracenote should be assumed materially higher, but no sourced figure exists to say how much.
- Sportradar's terms show the cost shape matters as much as the headline: US-dollar billing, non-refundable, minimum annual 5% rises, and a 25% holdover premium all weigh on a one-person studio.

### Gaps
- No credibly reported annual minimum for Opta/Stats Perform, Sportradar, Gracenote, Genius Sports or PA Media was found in trade press (SportsPro, SportBusiness, Sportico, The Athletic) within this session.
- No per-competition fee was found for any provider.
- No current Football DataCo price for any non-betting data licence was found.

## 5. Licence shape: term limits, deletion on termination, game/quiz categories

### Takeaway
Enterprise licences are term-limited, property-specific and revocable, and Sportradar's published terms explicitly require destruction of all data, derivatives and copies after termination, with written certification. That is incompatible with a game that bakes stored facts into a shipped binary or its own database. Quiz/trivia is not named as a category anywhere; "games" appear only as fantasy/predictor or as betting-adjacent "gaming", both of which need separate permission.

### Cited Findings
- Sportradar, deletion: on termination the customer must stop using the Products and "within thirty (30) days of the effective date of termination, commence" "the destruction and sanitization of all data and databases", including derivatives and copies; written certification is due "no later than ninety (90) days following the effective date of termination"; failure is a material breach; the clause survives termination (ss.7.4, 7.5) — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Sportradar, derivatives and scope: the customer may not "copy, modify or make derivative works of the Products" (s.2.2(i)); data may only be used for "display on the Properties authorized for the Products" (s.2.2(vii)); may not be used "in connection with any website, mobile application" beyond the listed Properties (s.2.3); may not be used to "develop a competitive product offering" (s.2.2(iv)); AI/ML training on Sportradar outputs is barred (s.5) — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Sportradar, betting/gaming: no use "in connection with or in combination with any gambling" purpose without written approval (s.2.10); a warranty that Products "will not be used in a betting, gaming, gambling, or wagering capacity" without approval (s.8(3)); no prediction-market use without consent (s.2.1). The terms have no clause specific to games, quizzes or fantasy — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Sportradar, attribution: a "powered by Sportradar" logo is required on the Properties (s.2.12), plus a third-party trademark disclaimer in the app's terms of use (s.2.9.1) — [Sportradar API terms](https://developer.sportradar.com/terms-and-conditions)
- Sportradar's Official Media Data Addendum grants "a limited, revocable right" for official league data **(snippet only)** — [Sportradar Official Media Data Addendum](https://developer.sportradar.com/Official_Media_Data_Addendum)
- Stats Perform's Football DataCo supply terms grant "a non-exclusive licence in the Territory during the Term to use and Reproduce the Football Data" for a permitted purpose, and allow termination if Football DataCo introduces a direct licensing scheme **(snippet only; page returned 403)** — [Stats Perform FDC terms](https://www.statsperform.com/fdcterms)
- Stats Perform positions the same event-level record as serving "betting, fantasy, broadcast, media and team-performance use cases"; games/quizzes are not listed as a category — [Stats Perform coverage and data rights](https://developers.statsperform.com/coverage-and-data-rights)
- Revocation in practice: Stats Perform terminated FBref's feed and FBref removed the Opta-derived advanced data on 20 January 2026 — [Awful Announcing](https://awfulannouncing.com/soccer/sports-reference-pulls-advanced-data-agreement-violation-dispute.html)
- Football DataCo treats fantasy/predictor and betting as needing a separate licence: "a separate data usage licence is required for any commercial usage of official data, which includes predictive/fantasy games and betting" **(snippet only; the sentence was returned by search as from a Football DataCo page but was not found on the pages fetched directly, so its exact location is unverified)** — [Football DataCo data partners](https://football-dataco.com/data-partners)

### Inferences
- The decisive problem for a trivia game is not price but shape. The game's asset is a persistent store of facts ("X played for Y from 1994 to 1997"). A licence that (a) limits use to display on named properties during a term, (b) bars derivative works, and (c) requires certified destruction of data and derivatives on termination means the question bank would have to be deleted if the subscription lapsed. Sportradar's terms say this in so many words; Stats Perform's "during the Term" wording and the FBref episode point the same way.
- Quiz use would need to be negotiated as a named permitted purpose/property. Since fantasy and predictor games are treated as a distinct commercial category by Football DataCo and betting-style "gaming" needs written approval at Sportradar, a consumer quiz should expect to be handled as a bespoke use case, not a standard media display licence.
- Mandatory "powered by" branding and trademark disclaimers are a minor cost but confirm that these licences assume a live, ongoing display relationship.

### Gaps
- Stats Perform's general (non-FDC) licence terms on deletion at termination were not obtainable; the inference rests on the FDC terms snippet and the FBref case.
- No published licence terms for Gracenote, Genius Sports, Enetpulse, DSG, PA Media or Wyscout were read; whether they require deletion on termination is unconfirmed (it is common practice, but that is background knowledge, not a cited finding).
- No provider document was found that expressly addresses trivia/quiz products.

## 6. Football DataCo: what it licenses, whether a trivia game needs a licence, and the court cases

### Takeaway
Football DataCo (owned by the Premier League, EFL and SPFL interests) commercialises "official" live match event and performance data, via Opta/Stats Perform for media and Genius Sports for betting; it lost its claim to rights in fixture lists in 2012 and now says itself that fixture lists need no licence. What the courts did uphold (2013) is a database right in the live "Football Live" database as a database: the Court of Appeal stated that no right is created in the underlying facts and that others could collect the data themselves. No published Football DataCo requirement was found that covers a quiz built from independently sourced historical squad facts, but Football DataCo asks to be consulted about "any other type of match data" and its position has been described in trade press as contentious.

### Cited Findings

**What it does and licenses (its own statements)**
- "Football DataCo manages the data rights of the professional football Leagues in England and Scotland"; its role is "to protect, market and commercialise the rights to official match related data"; it oversees "licencing and distribution of the Leagues official event and performance data worldwide" — [Football DataCo home](https://football-dataco.com)
- "Partners with rights to collect and distribute Official Data from Premier League, EFL and SPFL matches are Opta Sports and Genius Sports" — [Football DataCo data partners](https://football-dataco.com/data-partners)
- Media partner is Opta (Stats Perform); the page refers to live Opta data being "collected, analysed, databased and supplied" and to an "archive" used by Opta's editorial teams — [Football DataCo media data partner](https://football-dataco.com/data-partners-media)
- Stats Perform announced on 12 December 2024 that it had expanded its "long-term exclusive official media data partnership with Football DataCo" **(snippet only)** — [Stats Perform press release, 12 Dec 2024](https://www.statsperform.com/press/expanded-partnership-with-football-dataco/)
- Betting: "Betting and Gaming companies require an intellectual property licence to use Official Data"; use covers "extraction ... or reutilisation of Official Data from any source"; Genius Sports is the "exclusive partner to collect and distribute Official Data for the Betting and Gaming markets". "Official Data" and "gaming" are not defined on the page; fantasy, predictors, quizzes and historical data are not mentioned — [Football DataCo betting data licence requirements](https://football-dataco.com/betting-data-licence-requirements)
- Fixtures FAQ: "Fixture lists do not benefit from any protection under UK or EU law." No licence is needed to reproduce them. But: "You should enquire with Football DataCo regarding use of any other type of match data" — [Football DataCo FAQs](https://football-dataco.com/faqs)
- Logos and names FAQ: "Football DataCo does not have any licensing rights with regard to logos"; logos belong to leagues and clubs and commercial use needs their permission — [Football DataCo FAQs](https://football-dataco.com/faqs)
- Content usage (media) page covers only accreditation, match reports and match imagery: "The use of match imagery in a commercial context is strictly prohibited unless express permission has been given by the club(s) concerned", with betting and gaming given as examples of commercial use. It says nothing about data in games or quizzes — [Football DataCo content usage, media](https://football-dataco.com/content-usage-media)
- Its legal basis page states that "a sui generis database right exists for the database of live data produced on behalf of Football DataCo", that this was upheld on appeal, that UK database rights existing before 1 January 2021 continue post-Brexit, and that "Football DataCo uses these legal rulings when considering all aspects of its licencing programme". It does not address historical data — [Football DataCo EU Database Directive page](https://www.football-dataco.com/eu-database-directive)
- Trade press has described the claim that anyone accessing English and Scottish football data needs a licence as "a contentious point" **(snippet only)** — [iGaming Business, "Loaded terms in the football data debate"](https://igamingbusiness.com/sports-betting/loaded-terms-in-the-football-data-debate)

**Fixture lists: Football Dataco v Brittens Pools / Yahoo! / Stan James**
- High Court (Floyd J, 2010, [2010] EWHC 841 (Ch)): fixture lists were held protected by database copyright but not by the sui generis database right **(snippet only, from Out-Law headline)** — [Judgment](https://caselaw.nationalarchives.gov.uk/ewhc/ch/2010/841); [Pinsent Masons Out-Law](https://pinsentmasons.com/out-law/news/football-fixtures-protected-by-copyright-but-not-database-right-says-high-court)
- Background: the ECJ had already held in 2004 (the Fixtures Marketing cases) that football authorities could not claim the sui generis right in fixture lists — [Pinsent Masons Out-Law, 1 Mar 2012](https://www.pinsentmasons.com/out-law/news/football-fixture-lists-free-to-publish-following-ecj-ruling-expert-says)
- CJEU, Case C-604/10 Football Dataco v Yahoo! (1 March 2012): fixture lists are not protected by database copyright where rules and constraints leave no room for creative freedom. Significant labour and skill is irrelevant unless it shows originality in selection or arrangement; effort spent creating the data does not count; the test is the author's free and creative choices leaving a "personal touch"; national laws granting database copyright on other conditions are precluded — [Pinsent Masons Out-Law, 1 Mar 2012](https://www.pinsentmasons.com/out-law/news/football-fixture-lists-free-to-publish-following-ecj-ruling-expert-says)
- Court of Appeal follow-up ([2012] EWCA Civ 1696, November 2012): the claimants accepted they had no rights enabling them to charge fixture licence fees; Football DataCo, PA Sport (its subcontractor) and the Football League were ordered to carry a notice on their websites for a month; permission is no longer required and fees need no longer be paid; the claimants said they would not refund fees paid before 11 October 2012 **(snippet only; CMS page returned 403)** — [CMS Law-Now, Nov 2012](https://www.cms-lawnow.com/ealerts/2012/11/football-fixtures-finally-freed-from-fees); [Judgment](https://caselaw.nationalarchives.gov.uk/ewca/civ/2012/1696)

**Live match data: Football Dataco v Sportradar and v Stan James**
- High Court (Floyd J, 8 May 2012, [2012] EWHC 1185 (Ch)): no sui generis right in fixture lists; database right did subsist in the part of the PA database fed by the "Football Live" system **(snippet only)** — [Judgment](https://caselaw.nationalarchives.gov.uk/ewhc/ch/2012/1185)
- CJEU, Case C-173/11 (as recorded by the Court of Appeal): UK courts have jurisdiction over a party abroad where it "has an intention to target members of the UK public"; Sportradar conceded that intention (para 16) — [Football Dataco v Stan James, 2013 EWCA Civ 27](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27)
- Court of Appeal (Sir Robin Jacob, 6 February 2013, [2013] EWCA Civ 27), subsistence: Football Live is "indisputably a database" (para 30). Recording goals, scorers and times is "obtaining" existing facts, not "creating" data: "Only a metaphysicist would say a goal is not scored until the FBA tells the SIP that it has been scored" (para 39); a spectator reporting a goal "is not creating data" (para 68). Investment was "of the order of GBP 600,000 per annum" (para 69) — [Judgment](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27)
- Same judgment, what is protected: "No copyright or like right is created in the underlying data"; "What is protected is the database itself" (para 24). In rejecting an Article 10 argument the court noted that "others could collect the data for themselves" if willing to bear the expense and trouble (para 104) — [Judgment](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27)
- Same judgment, infringement and liability: copying was evidenced partly by seeded errors (para 80); Sportradar's data for "a substantial proportion" of non-Premier League matches came from Football Live (para 81); the judge's finding that later extraction of goals and times was insubstantial was reversed (para 87); UK punters infringed by receiving the dataset on their computers (para 73, 106(b)); both Sportradar and Stan James were joint tortfeasors with those users (para 106(c)), "not a case of secondary liability but one of primary liability along with another" (para 100); abuse-of-right and Article 10 defences failed (paras 102-105) — [Judgment](https://caselaw.nationalarchives.gov.uk/ewca/civ/2013/27)

### Inferences
- Reading Football DataCo's own pages together: the things it visibly licenses are (1) live/official event and performance data for media, via Opta; (2) official data for betting and gaming, via Genius Sports, with an IP licence on top; (3) media accreditation and match imagery. Fixture lists are expressly free. A standalone "historical data licence" is not offered or described anywhere on its site.
- The case law draws the line a trivia developer cares about. Copyright does not protect facts (Yahoo), and the sui generis right protects a database against extraction or re-utilisation of a substantial part of it, not the facts in it (Stan James, para 24). "Peter Beardsley played for Newcastle United from 1983 to 1987" is a fact. The legal risk attaches to where and how the facts were obtained: lifting a substantial part of someone's protected database (Football Live, Opta's archive, or indeed Transfermarkt's or any other compiler's database) is the infringing act, and Stan James shows liability can reach the downstream publisher and even its end users.
- So the practical question for this game is less "do I need a DataCo licence?" and more "from whose database did my facts come, and on what terms?". Facts compiled from openly licensed sources (for example Wikidata under CC0) or independently researched do not derive from Football DataCo's live database. Career spells, squad membership and manager tenures are also not the matchday event data that Football Live records.
- Football DataCo's instruction to "enquire ... regarding use of any other type of match data", its undefined "Official Data ... from any source" wording for betting and gaming, and the "contentious" label in trade press mean the body's commercial stance is broader than what the courts have actually upheld. A quiz that is not a betting, fantasy or predictor product, and that does not use Opta/Genius feeds, logos, kits or imagery, sits outside every licence category the site describes. Whether Football DataCo would nonetheless assert a claim is not something the public record answers.
- Separate from data rights: club and league names are usable as facts, but logos/crests are trademarks owned by clubs and leagues (FDC's own FAQ), so the trivia game's risk on branding is a different, non-DataCo matter.

### Gaps
- The sentence that "a separate data usage licence is required for any commercial usage of official data, which includes predictive/fantasy games and betting" was attributed by search to a Football DataCo page but could not be located on the pages fetched (home, data-partners, data-partners-media, content-usage-media, betting-data-licence-requirements, faqs, eu-database-directive). It may sit on /data-partners-betting, /terms-conditions or on the Stats Perform FDC terms page (403). Treat as probable but unverified.
- No statement from Football DataCo, a court, or a law firm was found that addresses quiz/trivia use of historical English or Scottish league facts specifically.
- Duration of the UK database right (understood to be 15 years from the end of the year the database was completed or made available, under the Copyright and Rights in Databases Regulations 1997, with substantial new investment restarting the term for the updated database) was not verified from a source in this session; the report writer should confirm at legislation.gov.uk (SI 1997/3032, reg 17) before relying on any "old data is out of protection" argument.
- Whether Football DataCo or the leagues have issued takedowns or demands to any trivia or grid game is unknown; none was found.
- The High Court 2010 and November 2012 Court of Appeal fixture rulings were not read in full; details rest on law-firm headlines and search snippets.
- The CJEU's own reasoning in C-173/11 on the place of re-utilisation was not read directly, only the Court of Appeal's one-line account of it.

## 7. What data do well-known football quiz and grid products use?

### Takeaway
Almost none of the popular football grid, "guess the player" or "missing XI" games disclose a data source. The only clearly documented cases found are first-party: Transfermarkt publishes its own quiz app on its own database, and Sports Reference owns Immaculate Grid / Immaculate Footy and runs it on its own (FBref) data. No independent quiz product was found crediting Opta, Sportradar or any enterprise provider.

### Cited Findings
- Transfermarkt: "Transfermarkt: Football Quiz" is published by Transfermarkt GmbH & Co. KG itself (games include "Guess the Transfer Fee" and "What's my value?") — first-party use of its own database — [App Store: Transfermarkt Football Quiz](https://apps.apple.com/app/id6475585374)
- Immaculate Grid / Immaculate Footy: Sports Reference (parent of Baseball Reference and FBref) acquired Immaculate Grid; the IMMACULATE GRID and IMMACULATE FOOTY trademarks are owned by Sports Reference LLC; its help pages say some players are excluded "due to league data coverage" and point to a Contributors and Sources page for data details **(snippet only)** — [Front Office Sports](https://frontofficesports.com/article/new-owner-of-immaculate-grid-baseball-game-eyes-football-other-sports/); [Sports Reference FAQ: World Cup categories](https://faq.sports-reference.com/portal/en/kb/articles/world-cup-categories)
- FBref's own soccer data came from Opta from 2022 until Stats Perform terminated the feed; advanced data was removed on 20 January 2026 while basic results, tables and scoring stats remained — [The IX Sports](https://www.theixsports.com/the-ix-soccer/fbrefs-loss-advanced-stats-womens-soccer-data-accessibility/); [Awful Announcing](https://awfulannouncing.com/soccer/sports-reference-pulls-advanced-data-agreement-violation-dispute.html)
- PlayFootball.Games (home of "Who Are Ya?" and "Missing 11"): the Missing 11 guide and footer name no data provider. Footer: "(c) 2026 PlayFootball.Games" and "All logos and brands are property of their respective owners and are used for identification purposes only"; only Privacy and Contact links — [PlayFootball.Games Missing 11 guide](https://playfootball.games/guides/how-to-play-missing-11)
- RenderFoot (football tic-tac-toe / soccer grid): says its player pool is "refreshed every week from our football data provider", provider unnamed **(snippet only)** — [RenderFoot Champions League tic-tac-toe](https://www.renderfoot.com/games/tic-tac-toe/champions-league)
- Tiki Taka Toe and Footy Tic Tac Toe App Store listings describe the game only; no data source stated **(snippet only)** — [App Store: Tiki Taka Toe](https://apps.apple.com/app/id6476237985); [App Store: Footy Tic Tac Toe](https://apps.apple.com/us/app/id6451378031)
- A community pipeline exists that turns Transfermarkt pages into structured datasets by scraping ("transfermarkt-datasets", also mirrored on Kaggle); one unrelated third-party quiz app on the App Store credits "TransferMarket" for player information. A credit line is not a licence **(snippet only)** — [GitHub: dcaribou/transfermarkt-datasets](https://github.com/dcaribou/transfermarkt-datasets); [Kaggle: Football Data from Transfermarkt](https://www.kaggle.com/datasets/davidcariboo/player-scores)
- Wikidata stores Transfermarkt player IDs (property P2446) and is used by identity-mapping projects that link players across Transfermarkt, FBref, UEFA, Sofascore and other providers **(snippet only)** — [GitHub: withqwerty/reep](https://github.com/withqwerty/reep/blob/main/README.md)

### Inferences
- The pattern is: the data owners make their own quiz products (Transfermarkt, Sports Reference), and independent games stay silent about sources. Silence plus weekly "data provider" refreshes and the abundance of Transfermarkt scrapers suggests many indie grid games run on scraped Transfermarkt/Wikipedia-type data or a cheap mid-tier API, not on enterprise licences. This is an inference from absence of credits, not a documented fact about any named game.
- No evidence was found that any indie football trivia game licenses Opta, Sportradar or Gracenote. Enterprise data in quizzes appears where the publisher already holds the licence for other reasons (broadcasters, newspapers, Opta's own editorial quizzes).
- The Sports Reference case cuts both ways for this studio: it shows a quiz product (Immaculate Footy) built on a licensed-and-owned database, and it shows that the Opta-licensed part of that database could be withdrawn at short notice while the basic factual layer (results, tables, scorers, and by implication squads and careers) stayed up.

### Gaps
- No developer write-up, FAQ or credits page was found for Who Are Ya?, Missing 11, Tiki Taka Toe, Football Grid (futbol-11), or Footy Tic Tac Toe that names a data source. Their sources remain unknown.
- Sporcle: not researched in this session. (Background knowledge, unverified here: Sporcle quizzes are user- and staff-authored by hand, not fed by a data provider.)
- "Opta-powered quizzes" (for example on The Analyst or newspaper sites) and FotMob's data supplier were not researched in this session. (Background knowledge, unverified here: FotMob has publicly credited Opta for match data.)
- Sports Reference's Contributors and Sources page for soccer was not read, so which provider now supplies FBref's remaining basic data and Immaculate Footy is unconfirmed.
- Transfermarkt's own terms of use and whether it offers any commercial data licence to third-party games were not found; this likely falls in another researcher's scope.
