# Rewarded ads, pass pricing, cosmetics and gem sinks for Pixel Pitch (research date: 12 December 2026)

Scope notes for the report writer:

- This file does not repeat the 7 December notes (`../Pixel Pitch business model review/spending_benchmarks.md` section 5 and `billing_and_tech.md` section 3). Those already hold the published eCPM tables (Appodeal Q4 2024, Tenjin, Playwire, TopOn), the December-to-January eCPM drop, the Appodeal "73.2 rewarded views per idle user" figure, the hybrid-casual Sports & Racing 71% IAP / 29% ads split, and the store fee schedule. Where I lean on them I say "earlier notes".
- Most public numbers on rewarded ads come from ad networks and mediation vendors selling the format. I label them "vendor". Independent, dated, genre-specific figures for idle or football-manager games are rare; the gaps are listed under each question.
- Sources marked "search excerpt only" were seen through a search result summary because the page itself returned 404/403 or did not show the figure when fetched. Treat them as weaker.
- All money arithmetic under "Inferences" is mine, built from the cited inputs. Dollar-to-pound conversions use an assumed $1.30 per £ that I did not look up.

## 1. Rewarded video eCPM in the UK and US (2025-2026), small-app discount, fill rate, seasonality

### Takeaway
Published US rewarded eCPM figures for 2025-2026 still cluster at about $15-20 (most trace back to one Appodeal 2024 dataset), and there is still no current UK figure: the only UK number found is Appodeal's UK iOS rewarded eCPM of about $10.35-10.93 for Q2 2023. Nobody publishes a "small new app" discount or fill rates; the only guidance is that eCPM under about 1,000 daily users is noisy and settles in the low thousands, and that mediation choice moves ad income by roughly 10-30% in vendor case studies.

### Cited Findings
- UK: Appodeal data on Statista puts UK iOS rewarded eCPM at about $10.35 to $10.93 during Q2 2023. This is the only UK-level rewarded figure found, and it is three and a half years old. — [Statista / Appodeal](https://statista.com/statistics/1400530/ecpm-rewarded-ads-ios-united-kingdom) (search excerpt only)
- US: the figures repeated across 2026 blog posts are $16.49 Android / $19.63 iOS for rewarded video; Playio's May 2026 round-up attributes them to MAF (an ad network) and gives $16-20 as its 2026 summary range, while another section of the same article quotes $25-30+ from Adnimation. The article gives no methodology or period. — [Playio, May 2026](https://blog.playio.co/rewarded-ad-benchmarks-2026)
- US: Mistplay (vendor, article dated 11 November 2025) quotes a US average of $15.15 for rewarded video and $12.65 for interstitial, source not stated. — [Mistplay](https://business.mistplay.com/resources/rewarded-ads-stats/)
- AppLixir (vendor, 2026, no dataset) says native mobile rewarded eCPM is "$20 to $40" in industry reports, that a US impression can clear 10x a tier-3 impression, and that Q4 runs high while January and early Q3 run low (no magnitudes). — [AppLixir](https://www.applixir.com/?p=4354)
- Small apps: Playwire's AdMob guide says apps under about 1,000 daily users see noisy numbers that can look better than they are, and eCPM only settles once volume reaches the low thousands; its published ranges are global, not UK. — [Playwire](https://www.playwire.com/blog/admob-ecpm-benchmarks-what-publishers-should-expect) (search excerpt only)
- Fill versus price: Google's AdMob help says higher eCPM floors tend to reduce fill, and AdMob has a benchmark report that compares an app's observed eCPM with similar apps. — [AdMob Help, eCPM floors](https://support.google.com/admob/answer/3418058); [AdMob Help, benchmark report](https://support.google.com/admob/answer/14660616?hl=en)
- AppLixir's illustration of why fill matters: a $10 eCPM at 30% fill earns less than $7 at 90% fill. Illustration, not data. — [AppLixir](https://www.applixir.com/?p=4354)
- Network share: AppLovin took 36% and Google AdMob 29% of mobile game ad revenue from January 2025 to May 2026 (Sensor Tower estimate, 19 countries). — [GameDev Reports summary of Sensor Tower, Jul 2026](https://gamedevreports.substack.com/p/sensor-tower-mobile-game-ad-monetization)
- Mediation effect, vendor case studies in idle games: Hyper Hippo (AdVenture Capitalist) reported ARPDAU up 25% on iOS and 13% on Android after moving to AppLovin MAX; Kolibri (Idle Miner Tycoon) reported ARPDAU up 12.52% and CPM up 12.65% after adding Pangle rewarded video to its waterfall; Qcplay (Super Snail, idle RPG) reported ad ARPDAU up 29% after adding the Unity Ads bidder. — [AppLovin case study](https://www.casestudies.com/company/applovin/case-study/hit-idle-game-publisher-moves-to-max-and-boosts-arpdau-by-25); [Pangle](https://pangleglobal.com/resource/27816); [Unity](https://unity.com/resources/qcplay)
- Long tail: games outside the top 1,000 account for 29% of mobile game ad revenue but only 9% of IAP revenue; the top 10 games hold 11% of ad revenue against 22% of IAP (Sensor Tower estimate). Ad income is much less concentrated in hits than purchase income. — [GameDev Reports summary of Sensor Tower, Jul 2026](https://gamedevreports.substack.com/p/sensor-tower-mobile-game-ad-monetization)

### Inferences
- UK planning range stays where the earlier notes put it: about $8-15 on iOS and $5-10 on Android. The one UK data point ($10-11 iOS, 2023) sits inside it. Use about $8 as a blended UK central case and about $15 for the US.
- For launch, haircut those again. A new app with a few hundred daily players, one or two demand sources and no bidding history should plan on the bottom of the range ($5-8 UK) until its own AdMob benchmark report says otherwise. The size of that haircut is my assumption; no source quantifies it.
- Running at least two strong demand sources through mediation (AdMob plus AppLovin, which together hold 65% of game ad revenue) is worth roughly 10-30% of ad income on the vendor evidence. For a Capacitor app the practical question is which mediation SDK the plugin supports, not which is best in theory.
- The long-tail finding is the encouraging one for a solo developer: ad revenue reaches small games in a way IAP revenue does not.

### Gaps
- No UK rewarded eCPM for 2025-2026 by platform from any source. Appodeal's country-level PDF reports are the likeliest place and were not readable this session.
- No published fill rate for rewarded video in the UK or US, for any network.
- No published measure of how eCPM differs for a low-volume new app versus the averages.
- No source obtained this session on how eCPM falls with each extra impression per user per day, which matters for an 11-a-day cap.
- AppLovin MAX and Unity LevelPlay rewarded eCPM by country: not found in a readable, dated form.

## 2. Opt-in rates, views per watcher, best placements, caps, and effect on purchases and retention

### Takeaway
The consistent range is that about 25-40% of daily players watch at least one rewarded ad and watchers see about 3-6 a day; Unity's 2023 network data puts casual games at 36% of DAU and shows need-based placements beating between-level ones (38.1% against 23.8%). A cap of 10 a day was binding in one idle game (doubling it raised ARPDAU 37%), and the claims that rewarded ads lift purchases and retention are all vendor correlations with obvious selection effects.

### Cited Findings
- Unity Mobile Growth and Monetization Report 2024 (2023 data, Unity's own network): share of daily active users watching rewarded ads was 38.4% in word games, 37.6% in RPGs and 36% in casual. Rewarded engagement rose 3.2% year on year in 2023. No figure for idle, simulation or sports in the coverage found. — [PocketGamer.biz on Unity's report](https://www.pocketgamer.biz/unity-global-rewarded-ad-engagement-rose-by-32-in-2023) (search excerpt only)
- Same Unity report, placement type: "context-sensitive" placements (offered when the player runs out of something) had 38.1% of users watching; a rewarded ad placed between levels had 23.8%. — [PocketGamer.biz on Unity's report](https://www.pocketgamer.biz/unity-global-rewarded-ad-engagement-rose-by-32-in-2023) (search excerpt only)
- Same Unity report, engagement by reward type: gacha 31.1%, additional moves 30.5%, daily rewards 30.3%. — [Mistplay citing Unity 2024](https://business.mistplay.com/resources/rewarded-ads-stats/)
- Kongregate (publisher of idle and collection games; blog post undated, likely 2016-2018): 25% to 50% of users engage with rewarded ads and watch 3 to 8 a day; its own target is at least 30% engagement and about 4 ads per day per player. Case studies: BattleHand about 25% participation, rising with player age, about 5.5 ads a day per participant; Realm Grinder (idle) 30-35% and about 4 a day. — [Kongregate developer blog](https://blog.kongregate.com/best-practices-in-game-ads) (search excerpt only; page returned 404 on direct fetch)
- Kongregate, Animation Throwdown (card collector): adding an "ad crate" raised views to Kongregate's target of about 7 a day per viewer and it stayed there; an earlier change to how the choice was surfaced lifted engagement to 17%. — [Kongregate developer blog](https://blog.kongregate.com/from-a-dev-optimizing-ad-revenue-through-gameplay-experiences) (search excerpt only; 404 on direct fetch)
- AppLovin's rule of thumb for "ad viewer rate" (unique ad viewers divided by DAU) on rewarded video: under 15% is poor, over 30% is strong. — [AppLovin](https://applovin.com/?p=7802) (search excerpt only; not visible when the page was fetched)
- Outlier: Next Games said 75-80% of its player base opted in to watch video ads (older, about 2016, mid-core titles). — [PocketGamer.biz](https://www.pocketgamer.biz/news/63206/next-games-ads-drive-revenue/) (search excerpt only)
- Cap test in an idle game: LBC Studios' Hempire capped rewarded videos at 10 per user per day. On one high-engagement Android store placement (6 impressions per daily engaged user) it tested a cap of 20. Result: ARPDAU up 37%, revenue per daily engaged user up 19%, engagement with the placement up 80%; the higher cap was then rolled out to other placements and iOS. No effect on retention or IAP is reported. Vendor case study, published 31 January 2024. — [Unity LevelPlay case study](https://unity.com/resources/lbc-studios)
- AppLovin's own best-practice page gives no numeric benchmarks. Its one frequency example is "offer only one or two rewarded videos per day"; it says the best spot is "where the user might need something extra", that the reward must have high value, and that the placement should be introduced in the tutorial or by a daily notification. It notes some developers report rewarded video increases IAP, and warns that for users who would have bought, an ad may not be the best choice. — [AppLovin MAX best practices](https://support.applovin.com/en/max/best-practices/tips-for-using-rewarded-videos-more-effectively)
- Football manager precedent: a GDC session listing says the Top Eleven team increased rewarded video revenue by 200% through optimisation (description only, no data). In May 2026 Nordeus made TyrAds its primary partner for rewarded engagement in Top Eleven. — [GDC Vault](https://gdcvault.com/play/1025019/10-Lessons-Learned-Working-on); [PocketGamer.biz](https://www.pocketgamer.biz/tyrads-announces-exclusive-strategic-partnership-with-nordeus)
- Purchases, vendor claims: users who engage with rewarded ads are 4x more likely to make an in-app purchase, and average spending rises 326% after an ad engagement (Unity, year not stated, via Mistplay). Kongregate's analytics lead said rewarded viewership predicts IAP conversion. These are correlations: engaged players do more of everything. — [Mistplay](https://business.mistplay.com/resources/rewarded-ads-stats/); [Kongregate developer blog](https://blog.kongregate.com/best-practices-in-game-ads) (search excerpt only)
- Retention, vendor claims: 30-day retention of about 53% for players who watched one rewarded video and up to 68% for several (ironSource study via Digiday, year not stated); Tapjoy's analysis of 500M+ users gave 53.2% D30 for players with at least one view in week one against 12-13% for non-watchers. Same selection problem. — [Mistplay](https://business.mistplay.com/resources/rewarded-ads-stats/); [Playio, May 2026](https://blog.playio.co/rewarded-ad-benchmarks-2026)
- Revenue lift, vendor claims: Adjust cites an average revenue increase of 41% from adding rewarded video; MAF/Mistplay cite ARPDAU up 30% and 66% in case studies. — [Adjust](https://www.adjust.com/blog/understanding-rewarded-video-ads) (search excerpt only); [Mistplay](https://business.mistplay.com/resources/rewarded-ads-stats/)
- Cannibalisation warning: one guide advises keeping the value of ad rewards below the IAP equivalent so ads do not replace purchases; AppsFlyer's caution on the same point is in the earlier notes. — [Unity, rewarded placement fundamentals](https://blog.unity.com/games/fundamentals-of-rewarded-video-ad-placements) (search excerpt only)

### Inferences
- Plan on 25-35% of Pixel Pitch's daily players watching at least one ad, and watchers averaging 3-5 a day. That gives 0.75 to 1.75 impressions per daily player, about 1.2 in the middle. Kongregate's 30% and 4 a day is the cleanest single reference and it comes from idle and collection games.
- Pixel Pitch's five placements map well onto the evidence. The stadium coin bonus is the classic idle "collect more" placement (Idle Miner Tycoon's "idle cash gain", Hempire's store placement) and is likely to carry most views. Extra arcade play and retry-a-missed-chance are "context-sensitive, ran out of something" placements, the best-performing type in Unity's data. Pack bonus is a gacha-type reward, the top reward type in Unity's data. Streak save is a once-a-day edge case and will earn little, but protects retention.
- The per-placement caps (3, 3, 2, 2, 1) are more likely to bind than the total of 11. Hempire's best single placement ran at 6 views per engaged user per day before its cap was raised. A watcher who likes the stadium bonus is stopped at 3. The first tuning test should be raising the stadium coin bonus cap (for example to 5 or 6, on a timer so it cannot be chained), with the reward size per view reduced if the economy needs it.
- The total cap of 11 is within the range other idle games use (Hempire ran 10, then 20 on one placement; Kongregate targets 4-7 views per viewer). It is not obviously too low, and an average watcher will not reach it.
- "Rewarded ads lift purchases" is not safe to assume. The safe design rule from the sources is that an ad reward must be smaller than what gems buy. Pixel Pitch already prices that way: a retry costs one ad or 10 gems, and 10 gems is about 7-12p of purchase value against roughly half a penny of ad income.

### Gaps
- No engagement-rate or views-per-watcher figure specific to football manager or sports games.
- No controlled test showing whether rewarded ads raise or lower purchases; every figure is a correlation from a vendor.
- No published evidence on streak-save placements.
- Kongregate's figures are old and were only seen through search excerpts.

## 3. Ad income per daily player for a rewarded-only game, with a worked estimate for Pixel Pitch

### Takeaway
For a rewarded-only design like Pixel Pitch, a realistic UK ad income is about $0.01 per daily player per day (range $0.003 to $0.026), and about $0.018 in the US (range $0.006 to $0.044). That is roughly £220 a month per 1,000 UK daily players in the central case. No small-studio case study with real rewarded-only ARPDAU figures was found.

### Cited Findings
- Inputs used: 25-50% engagement and 3-8 views per watcher (Kongregate), 36% of DAU in casual games (Unity 2024), UK iOS rewarded about $10-11 in 2023 (Appodeal/Statista), US about $15-20 (Mistplay, Playio). — sources as in sections 1 and 2: [Kongregate](https://blog.kongregate.com/best-practices-in-game-ads); [PocketGamer.biz on Unity](https://www.pocketgamer.biz/unity-global-rewarded-ad-engagement-rose-by-32-in-2023); [Statista / Appodeal](https://statista.com/statistics/1400530/ecpm-rewarded-ads-ios-united-kingdom); [Mistplay](https://business.mistplay.com/resources/rewarded-ads-stats/)
- AppLixir's worked examples for web games use 0.4 to 2.0 ads per DAU and give revenue per DAU of $0.0032 and $0.016. Illustrations, not measurements, but the same order as the estimate below. — [AppLixir](https://www.applixir.com/?p=4354)
- In mature markets ads are a minority of game revenue: IAP is 77-90% of revenue in the US, Canada, South Korea and Japan, and US ads were 22.1% of revenue in January-May 2026 (Sensor Tower estimates). — [GameDev Reports summary of Sensor Tower, Jul 2026](https://gamedevreports.substack.com/p/sensor-tower-mobile-game-ad-monetization)
- Hempire's 37% ARPDAU gain from a higher cap shows ad ARPDAU in an idle game is sensitive to caps, more than to eCPM. — [Unity LevelPlay case study](https://unity.com/resources/lbc-studios)

### Inferences
- Formula: ad income per daily player = share of players who watch x views per watcher x eCPM / 1,000.

| Case | Watchers | Views per watcher | Impressions per daily player | UK eCPM | UK income per daily player | US eCPM | US income per daily player |
|---|---|---|---|---|---|---|---|
| Low | 20% | 3 | 0.6 | $5 | $0.003 | $10 | $0.006 |
| Central | 30% | 4 | 1.2 | $8 | $0.0096 | $15 | $0.018 |
| High | 40% | 5.5 | 2.2 | $12 | $0.026 | $20 | $0.044 |

- Per 1,000 daily players over 30 days, central case: about $288 in the UK (about £220 at an assumed $1.30 per £) and about $540 in the US. Low case UK: about $90. High case UK: about $790.
- These are before two deductions the table does not include. First, fill below 100% and failed loads. Second, pass holders, who get the rewards without watching: they are the most engaged players and would have been the heaviest watchers, so even 3-5% of daily players holding a pass could remove 10-25% of impressions (assuming they would have watched 5-8 a day; my assumption).
- A single player who hits the full cap of 11 every day earns the developer about $0.09 a day at an $8 eCPM, or about $2.46 over a 28-day season (about £1.90). A typical watcher at 4 a day earns about $0.90 a season (about £0.70). The net from one £3.99 pass is about £2.83 (see section 5). So converting a typical watcher to a pass holder roughly quadruples that player's income, and only a UK player who hits the cap daily at a high eCPM is worth as much in ads as in pass income. In the US, where eCPM is about double, a cap-level watcher can be worth more in ads than a $4.99 pass nets.
- Ad income is likely to be the same order of magnitude as pass income at launch, not a rounding error. Illustration with assumed inputs: if 2% of monthly players buy a pass netting £2.83 and daily players are 20% of monthly players, pass income is about £0.010 per daily player per day, against about £0.007 from ads in the UK central case.
- This lines up with the earlier notes' cross-checks (ads at roughly 30-40% on top of purchase income for casual and hybrid sports games).

### Gaps
- No public rewarded-only ad ARPDAU from a named small studio in 2025-2026. Every "ARPDAU up X%" case study gives a percentage, never the level.
- No measured fill rate to turn the table into net figures.
- The pass-holder deduction is my assumption; no source measures how much ad inventory an "ad-free rewards" perk removes.

## 4. "Get the ad rewards without watching" inside a pass or as a one-off purchase

### Takeaway
There is solid precedent for the mechanic (Idle Miner Tycoon sells a permanent one-off "No Ads Bundle" that grants every ad boost instantly), but almost no published conversion data; the one hard number is a 0.08% conversion on a $1.99 remove-ads purchase in an interstitial-driven arcade game, where the purchase earned about 5% of what ads did. In a rewarded-only game the perk is a convenience benefit, so it works better as a reason to buy the pass than as a product on its own.

### Cited Findings
- Idle Miner Tycoon (Kolibri): the "No Ads Bundle" removes the need to watch any video ad; the player still presses the ad boost button and the effect applies instantly. It is a one-time, permanent purchase with no subscription, and includes some boosts and Super Cash that are not permanent. It does not remove special-offer pop-ups. The price varies by platform and country and is not stated. — [Kolibri Games help centre](https://kolibri-games.helpshift.com/hc/en/3-idle-miner-tycoon/faq/98-what-is-the-no-ads-offer)
- Breakout Ninja (premium-feel arcade game with interstitials; Game Developer article, date not confirmed, about 2017): the $1.99 ad-removal purchase converted at 0.08% and earned about $1,100 against $23,000 of ad revenue in the same period. — [Game Developer](https://gamedeveloper.com/business/-i-breakout-ninja-i-dev-highlights-the-waning-appeal-of-ad-removal-iaps) (search excerpt only)
- Across the top 100 downloaded games, only seven had a pop-up offer that sold ad removal alone with no other items; the analysis warns that players get confused about whether rewarded ads are removed too. — [PocketGamer.biz](https://www.pocketgamer.biz/the-key-to-success-how-top-100-downloaded-games-implement-interstitial-ads-and-related-in-app-purchases) (search excerpt only)
- The common pattern in other publishers' help pages is that a "No Ads" purchase removes forced ads only and leaves optional rewarded ads in place (Rollic). NimbleBit removes interstitials permanently after any purchase in its shop. — [Rollic help](https://rollic.helpshift.com/hc/en/4-rollic/faq/387-why-am-i-still-seeing-ads-after-purchasing-the-no-ads-option); [NimbleBit support](https://support.nimblebit.com/support/solutions/articles/150000204317-interstitial-ads-and-video-offers)
- Price points seen: Archer Forest "Ad Block Package" at about $8 (fan guide, low authority); general IAP conversion context is 1-3% of daily active users engaging in IAP (Unity). — [Alucare guide](https://www.alucare.fr/en/ad-block-et-pass-vip-dans-archer-forest/); [Unity blog](https://unity.com/blog/how-to-overcome-the-in-app-purchase-revenue-gap-in-2023) (both search excerpt only)

### Inferences
- Bundling ad-skip into the League Pass is the better structure for income: it recurs every 28 days, whereas Idle Miner Tycoon's permanent version is sold once. A permanent ad-skip sold at a few pounds would remove the heaviest watchers from the ad pool for good; if it were ever sold as a one-off it would need a price well above one season of pass income (Idle Miner Tycoon's sits in the higher price tiers in my recollection, not verified this session).
- The perk needs to be the headline of the pass pitch for watchers. The natural moment to sell it is on the ad prompt itself ("Pass holders collect this without the ad"), after a player has watched several ads in a day. That targets exactly the player for whom the pass is worth about four times their ad income (section 3).
- The wording must say plainly that there are no forced ads at all and that the pass skips the optional ones, to avoid the confusion PocketGamer describes.
- Pass holders still face the same daily caps on the bonuses, presumably. If they do not, the pass sells an economy advantage as well as convenience, which changes its value and its balance risk.

### Gaps
- No conversion rate for an ad-skip perk inside a pass or VIP subscription, in any genre.
- No price or sales data for Idle Miner Tycoon's No Ads Bundle.
- The Breakout Ninja figure is from a different model (forced ads, one-off purchase) and is old.

## 5. Battle and season pass price, conversion, length and second tiers; is £3.99 low?

### Takeaway
£3.99 is at the bottom of the normal range: $4.99 is the most common entry price across passes, Brawl Stars charges $6.99 and $9.99, Marvel Snap $9.99 and $14.99, and EA Sports FC Mobile's Star Pass about $10-15. A 28-day, 30-tier season is the modal design. No public A/B price test for a pass was found, and conversion figures in circulation are unsourced, so the pass price has to be tested in-game.

### Cited Findings
- Survey of 44 free-to-play games with additional paid pass offers (2023-2024, Gradient Universe / Playliner data): $4.99 is the most common first-tier price; $19.99 is common as a second tier (10 games); 40 of 44 offer two paid options and 4 offer three; only 9% sell the pass for premium currency. Season lengths run from 2 to 45 days, with a cluster at 26-31 days and 7 days the single most common (these include short event passes). Milestones run from 10 to 200, with 30 the most common (12 games) and 50 next (6 games). — [PocketGamer.biz, Aug 2024](https://www.pocketgamer.biz/using-a-multiple-paid-pass-to-boost-player-choice-rewards-playtimes-and-revenue/)
- Brawl Stars: Brawl Pass $6.99, Brawl Pass Plus $9.99, 70 levels; a discounted $2.99 pass is offered to first-time buyers and lapsed purchasers. The article says revenue rose 30% after the multiple paid pass was introduced, with no baseline or method given. — [PocketGamer.biz, Aug 2024](https://www.pocketgamer.biz/using-a-multiple-paid-pass-to-boost-player-choice-rewards-playtimes-and-revenue/)
- Marvel Snap (card collector with no paid packs): season pass $9.99, or $14.99 for Premium+ with 10 levels included; individual levels cost 150 gold; the premium pass contains at least $13 worth of gold; pass cosmetics are exclusive to their season. The free track is mostly currency and some cosmetics. — [Deconstructor of Fun, May 2023](https://www.deconstructoroffun.com/blog/2023/5/23/marvel-snap-the-definitive-deconstruction); [Out of Games guide](https://outof.games/marvel-snap/guides/275-a-guide-to-marvel-snaps-season-pass/) (the second search excerpt only)
- EA Sports FC Mobile: the TOTY 2025 Star Pass was reported at $11.59 with a premium bundle at $23.19; another Star Pass was described as typically $9.99-14.99 depending on region. No UK pound price found; Codashop UK lists the Premium Star Pass at 999 Silver (May 2025). — [Sportskeeda, TOTY 2025](https://www.sportskeeda.com/mobile-games/ea-fc-mobile-toty-2025-star-pass-price-rewards-get-pass-credits); [Sportskeeda, Pitch Beats](https://www.sportskeeda.com/mobile-games/ea-fc-mobile-pitch-beats-star-pass-best-rewards-price-get-credits); [Codashop UK](https://news.codashop.com/uk/?p=16108) (all search excerpt only)
- Aggregator figures, unverified: average mobile battle pass price $4.99-6.99 and conversion of 18.4% of monthly active users (attributed to Sensor Tower, original not found); only 38.5% of paying players complete all tiers (attributed to GameAnalytics); a May 2026 catalogue snapshot gives a median pass price of $9.99. The table these come from is internally inconsistent. — [Voxbooster](https://voxbooster.com/blog/battle-pass-statistics-2026/); [MWM glossary](https://mwm.ai/glossary/battle-pass)
- Price testing tools exist on both sides: Google Play Console runs price experiments on in-app products by market, and RevenueCat documents A/B price tests (and warns that Firebase-style tests show conversion, not revenue). A 2026 testing guide suggests testing 30 against 50 tiers and the free-to-premium reward ratio; its claim that small price changes move conversion 20-40% is unsourced. — [Google Play Console](https://play.google.com/console/about/price-experiments); [RevenueCat](https://www.revenuecat.com/blog/engineering/mobile-app-a-b-price-testing-guide); [Game Growth Advisor, Apr 2026](https://gamegrowthadvisor.com/blog/2026-04-23-mobile-game-ab-testing-guide-2026/)
- Older price-test evidence from a card game: Kongregate's Spellstone tested a $4 against an $8 starter pack; retention was very similar, players preferred the higher-priced pack and it earned more. — [Android Developers Blog, Aug 2016](https://android-developers.googleblog.com/2016/08/5-tips-to-help-you-improve-game-as-a-service-monetization.html) (search excerpt only)

### Inferences
- Net income from one £3.99 pass is about £2.83 (£3.99 less 20% VAT is £3.33, less a 15% store fee). At £4.99 it is about £3.53, and at £5.99 about £4.24. Moving from £3.99 to £4.99 raises net per pass by 25%, so the higher price wins unless it loses more than a fifth of buyers.
- £3.99 is defensible for an unknown game with no licence, and a low first price follows Brawl Stars' $2.99 first-time offer. The stronger structure on the evidence is a normal price of £4.99 with a £2.99-3.99 first-season price for new buyers, rather than £3.99 for everyone forever. Prices are hard to raise on existing buyers, so decide before launch.
- A second tier is close to standard (40 of 44 games in the survey). A "League Pass Plus" at £7.99-9.99 that includes tier skips or a block of gems follows Marvel Snap ($14.99 for 10 levels) and Brawl Stars ($9.99), and gives the keenest players a second step without adding content.
- 28 days and 30 tiers matches the modal design. There is no evidence that a 14-day season earns more; short passes in the survey are event passes run alongside a monthly one, which is the form to copy later if at all.
- Test order on Android first (Play price experiments by market): £3.99 against £4.99, then the first-season discount, then the Plus tier.

### Gaps
- No public A/B test of battle pass price or season length with revenue results.
- No primary, dated figure for pass conversion as a share of active players or of payers (same gap as the earlier notes).
- No UK pound prices for passes in Top Eleven, eFootball, Score! Hero or FC Mobile. Whether Apple's and Google's UK tiers map $4.99 to £4.99 or £3.99 today was not checked.
- The Brawl Stars 30% uplift from a second tier has no baseline or period.

## 6. Starter packs and one-off offers

### Takeaway
The published guidance is old but consistent: show a starter offer in about the third to fifth session, keep it open for a few days, and price it low enough to be a first purchase but not so low that it leaves money behind; in one card game more than half of first-time buyers chose the starter pack over ordinary gem packs, and a $8 pack beat a $4 one. Marvel Snap's welcome bundle is $2.99, so £1.99 is at the low end.

### Cited Findings
- Google's guidance (2016): show the starter pack within roughly the first three to five sessions and keep it available for three to five days. BattleHand shows its starter pack around the fourth session for 36 hours, and over 50% of players chose it over the regular gem offers (share of purchasers, single game). — [Android Developers Blog, Aug 2016](https://android-developers.googleblog.com/2016/08/5-tips-to-help-you-improve-game-as-a-service-monetization.html) (search excerpt only)
- Same source: first-time buyer conversion matters most because churn drops significantly after the first purchase; Spellstone's $8 pack earned more than its $4 pack with similar retention. — [Android Developers Blog, Aug 2016](https://android-developers.googleblog.com/2016/08/5-tips-to-help-you-improve-game-as-a-service-monetization.html) (search excerpt only)
- Marvel Snap's Welcome Bundle is $2.99 and contains a card variant, an avatar and 700 gold; Deconstructor of Fun criticises it because the card can also be earned in play, and recommends making bundle value obvious and creating spend options early in onboarding. — [Deconstructor of Fun, May 2023](https://www.deconstructoroffun.com/blog/2023/5/23/marvel-snap-the-definitive-deconstruction)
- A 2015 Amazon Appstore study, cited by PocketGamer.biz, found a large share of purchases happen within the first 24 hours after install (the excerpt's wording on the exact share is ambiguous; it mentions 18% of all revenue). — [PocketGamer.biz, starter bundles](https://www.pocketgamer.biz/comment-and-opinion/64530/best-practices-starter-bundles/entry/1/) (search excerpt only)
- Brawl Stars' discounted $2.99 pass for first-time and lapsed buyers is the current form of a starter offer: the pass itself at an introductory price. — [PocketGamer.biz, Aug 2024](https://www.pocketgamer.biz/using-a-multiple-paid-pass-to-boost-player-choice-rewards-playtimes-and-revenue/)

### Inferences
- Pixel Pitch has two low one-off prices close together (£1.99 starter, £2.99 Chairman's Licence) under a £3.99 pass. Three first purchases within £2 of each other compete for the same decision. On the Spellstone and Marvel Snap evidence the starter could sit at £2.99-4.99 with visibly more in it, or the first purchase could simply be the pass at an introductory price.
- Timing rule to adopt: first shown around session four (not at first launch), with a visible end time of two to three days, and content that cannot be earned in play.
- A starter offer that includes the first season's pass would move the player onto the recurring product straight away, which matters more than the one-off income.

### Gaps
- No 2024-2026 benchmark for starter pack conversion or price; everything dated is from 2015-2016.
- No evidence on two one-off offers against one.

## 7. Cosmetics in non-competitive, mostly single-player mobile games

### Takeaway
No evidence was found that kits, stadium looks or frames sell in a single-player football management game; cosmetics earn where other players see them, and the football examples that exist sell licensed club kits in multiplayer games. Treat kits as a modest gem sink and a pass reward, not as a revenue line.

### Cited Findings
- Decorative skins were present in 44% of the top 20% grossing US mobile games and 77% in China (GameRefinery 2021, via Naavik). Prevalence among top earners, not revenue share. — [Naavik, Selling Cosmetics part 1](https://naavik.co/deep-dives/selling-cosmetics-part1/) (search excerpt only)
- Football Strike (multiplayer free-kick game) sold official club kits (Barcelona, Borussia Dortmund, Schalke, Zenit) at $4.99. — [PocketGamer.biz](https://www.pocketgamer.biz/how-does-football-strike-monetise/) (search excerpt only; older article)
- A Game Developer piece on post-launch monetisation says a cosmetic skin model only works where there is something to reskin "and some reason for doing so". — [Game Developer](https://www.gamedeveloper.com/game-platforms/post-launch-monetization-the-state-of-the-art-from-mobile-) (search excerpt only)
- Marvel Snap is the closest working case of cosmetics in a card collector: card variants sell for 700-1,200 gold (about $10-20), and season-exclusive variants drive the pass. It is a player-versus-player game, so the variants are seen by opponents. Deconstructor of Fun's criticism is that cosmetic-only spending gives low spend depth and revenue fell after the early months as spenders bought what they wanted. — [Deconstructor of Fun, May 2023](https://www.deconstructoroffun.com/blog/2023/5/23/marvel-snap-the-definitive-deconstruction)
- GameRefinery noted football-themed updates around the 2022 World Cup lifted revenue in several mobile games (no breakdown by item type). — [GameRefinery](https://gamerefinery.com/how-mobile-games-developers-celebrated-the-world-cup) (search excerpt only)

### Inferences
- Pixel Pitch kits at 150-300 gems cost roughly £1.10 to £3.70 depending on which gem pack the player bought (80 gems for £0.99 is 1.24p a gem; 2,800 for £19.99 is 0.71p). That is in line with Football Strike's $4.99 for a licensed kit, given Pixel Pitch's kits are unlicensed.
- Cosmetics will sell better if they are seen: on a league table against other managers, on a shareable club card, or in any head-to-head view. Without that, expect kits to be bought once by a minority and then ignored.
- The stronger use of cosmetics is the Marvel Snap one: a season-exclusive kit, badge or card frame as the visible reason to buy this season's pass, never sold again.
- A World Cup or major tournament tie-in is the one football-specific cosmetic moment with evidence behind it.

### Gaps
- No sales data for cosmetics in Top Eleven, Football Manager Mobile, Score! Hero, Retro Bowl or any single-player sports game.
- No evidence either way on stadium skins or card frames specifically.

## 8. Hard-currency sinks without paid loot boxes; is a guaranteed or choice item a workable replacement for packs?

### Takeaway
Yes, but expect less spending depth than paid packs would give: Marvel Snap built a large business on a pass, direct-purchase cosmetics and bundles with no paid packs, and Brawl Stars lost about 14% of revenue in the five months after it replaced boxes with direct purchase, recovering only when it rebuilt progression around other things. The lesson both analyses draw is that gems need several clear, repeatable uses and that a direct way to get a specific wanted item should exist.

### Cited Findings
- Marvel Snap, what gold (hard currency) buys: daily-offer variants at 700-1,200 gold, credits (progression), season pass levels at 150 gold each, bundles, and a weekly token offer (600 collector tokens for 650 gold). Net revenue was over $70M in its first seven months on about 16M installs; daily revenue ran about $323k at baseline and fell below $250k by March-April 2023. — [Deconstructor of Fun, May 2023](https://www.deconstructoroffun.com/blog/2023/5/23/marvel-snap-the-definitive-deconstruction)
- Deconstructor of Fun's lessons from Marvel Snap for a collector with no paid packs: keep earned currency scarce early because hoarded surplus kills later spending; give every currency a clear sink; offer a direct way to get specific cards so collectors are not stuck waiting; make bundle value obvious; create spend options early. Its criticisms: gold was too generous, card acquisition too indirect, spend pressure low. — [Deconstructor of Fun, May 2023](https://www.deconstructoroffun.com/blog/2023/5/23/marvel-snap-the-definitive-deconstruction)
- Marvel Snap's lead, Ben Brode, has said a no-monetisation model would not be sustainable; another analysis describes the game as cosmetics-first with no cards locked behind gacha, where spending gets cards sooner. — [Axios, Nov 2022](https://www.axios.com/2022/11/10/marvel-snap-ben-brode-interview); [PocketGamer.biz](https://www.pocketgamer.biz/is-marvel-snaps-laid-back-monetization-working) (both search excerpt only)
- Brawl Stars removed loot boxes in December 2022 and replaced them with a credit system, linear character unlocks and direct purchase. Deconstructor of Fun estimated revenue fell 14% over the following five months (excluding December), while noting the game had been declining since May 2021. At GDC 2024 Supercell's Frank Keienburg said the removal led to a week-over-week revenue drop with no sign of rebound. — [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/why-removing-loot-boxes-in-brawlstars-failed); [GDC Vault](https://www.gdcvault.com/play/1034604/-Brawl-Stars-Learnings-from) (search excerpt only)
- Brawl Stars later grew monthly players 2.4x, daily players 3.9x and revenue 8.8x between June 2023 and February 2024 after further changes (second-hand figure). — [mobilegamer.biz](https://mobilegamer.biz/supercell-explains-brawl-stars-big-comeback-from-an-all-time-low-to-8-8x-revenue/) (search excerpt only)
- Naavik noted that before the change a legendary brawler cost roughly 7,200 gems, about $400, through boxes, which is why direct purchase lowers the ceiling on spend. — [Naavik, Dec 2022](https://naavik.co/digest/december-22-2022/) (search excerpt only)
- GameRefinery has tracked several mobile games moving away from gacha. — [GameRefinery](https://gamerefinery.com/the-mobile-games-moving-away-from-gacha) (search excerpt only)
- Regulatory context from the earlier notes: paid random items carry PEGI 16 for titles submitted from June 2026, which is the reason Pixel Pitch does not sell packs. See `billing_and_tech.md` section 5.

### Inferences
- Pixel Pitch's gem sinks today are shallow. Repeatable: energy refill (50), early kick-off (20), warm-up retry (10). One-off or finite: bench places (50), kits (150-300). A player who buys the £19.99 pack has 2,800 gems, which is 56 energy refills. There is nothing a keen spender wants repeatedly at a meaningful price, which is the Marvel Snap criticism in miniature.
- A direct-purchase "pick a player" offer is the best-supported addition, and it is not a random item, so it does not bring the PEGI 16 rule into play. Forms with precedent: a rotating daily or weekly shop of specific named cards for gems (Marvel Snap's daily offer); a choice of one from three; a pity-style "pick any card of this rarity" token at a high gem price. Price it against how long the card takes to earn by play.
- Other sinks with precedent in the sources: pass tier skips for gems (Marvel Snap, 150 gold a level), buying the pass itself with gems for players who saved up (9% of games in the survey do), event entries, and speed-ups on timers (Pixel Pitch's early kick-off is one).
- Keep free gem income tight in the first weeks. Both analyses say generosity early leaves spenders with a stockpile and nothing to buy.
- Expect lower spend per payer than a pack-selling competitor. The earlier notes' spend-per-payer benchmarks come mostly from games that sell random items; a direct-purchase game should plan below them.

### Gaps
- No revenue split for Marvel Snap between pass, bundles and gold.
- No controlled comparison of direct purchase against gacha in a card collector; the Brawl Stars evidence is confounded by an existing decline and by later changes.
- No data on "pick a player" offers in football card games specifically; EA Sports FC Mobile and similar titles sell random packs.

## 9. Share of revenue from ads against purchases in idle and football manager games

### Takeaway
In the US and other mature markets ads are about 10-25% of mobile game revenue overall and purchases dominate; no source gives a split for idle games or football managers specifically, and the nearest figures are hybrid-casual Sports & Racing at 29% ads (earlier notes) and Candy Crush at 10-15% ads.

### Cited Findings
- Mature markets (US, Canada, South Korea, Japan): IAP is 77-90% of game revenue. US, January-May 2026: ads were 22.1% of revenue. In India, Indonesia and Brazil ads are roughly 55-70%. Sensor Tower estimates. — [GameDev Reports summary of Sensor Tower, Jul 2026](https://gamedevreports.substack.com/p/sensor-tower-mobile-game-ad-monetization)
- Where ad revenue sits by genre: hypercasual and casual each about 40% of in-game ad revenue, hybrid-casual 16%; puzzle games take 53% of ad revenue and arcade 13%. No figure for idle, simulation or sports. — [GameDev Reports summary of Sensor Tower, Jul 2026](https://gamedevreports.substack.com/p/sensor-tower-mobile-game-ad-monetization)
- Case figures: Candy Crush earns 10-15% of revenue from ads; Pixel Flow! about $34M a month of which $7-8M is ads (about 21-24%); Gecko Out 81-90% from IAP. Top hybrid-casual games that lead with IAP earn several times more than those led by ads. — [GameDev Reports summary of Sensor Tower, Jul 2026](https://gamedevreports.substack.com/p/sensor-tower-mobile-game-ad-monetization)
- Unity's 2022 monetisation report grouped simulation with genres that earn more from a single ad format (rewarded or interstitial), and said role-playing and strategy games earn more of their ad revenue from rewarded video. — [Unity Monetization Insights 2022](https://unity.com/monetization-insights-mobile-report-2022) (search excerpt only)
- Football manager incumbents do use rewarded formats: Top Eleven's rewarded video optimisation (GDC) and its 2026 rewarded partnership with TyrAds. No revenue share disclosed. — [GDC Vault](https://gdcvault.com/play/1025019/10-Lessons-Learned-Working-on); [PocketGamer.biz](https://www.pocketgamer.biz/tyrads-announces-exclusive-strategic-partnership-with-nordeus)

### Inferences
- For a UK and US audience, plan on ads being 20-35% of Pixel Pitch's revenue once purchases are working, and a larger share (possibly half or more) in the first months when few players have paid. That matches section 3's estimate that ad and pass income per daily player start at a similar size.
- If Android players from lower-eCPM countries arrive in numbers, the ad share rises but income per player falls sharply; the UK and US figures in section 3 do not apply to them.
- An ad-led version of this game is not the goal. Sensor Tower's observation that IAP-led hybrids earn several times more supports keeping ads as the lower tier under the pass.

### Gaps
- No published ads-to-purchases split for idle games as a genre in 2025-2026, nor for Top Eleven, Online Soccer Manager or other football managers.
- The Sensor Tower report gives no separate UK split.

## 10. Store fees for small developers in 2026 and ad-network payment thresholds

### Takeaway
Purchases net about 85% of the VAT-exclusive price on both stores at this scale (unchanged from the earlier notes), and ad income carries no store fee but is paid by AdMob only once the balance reaches £60, which in the UK central case needs roughly 270 daily players for a month.

### Cited Findings
- Apple Small Business Program: 15% commission on paid apps and in-app purchases for developers with up to $1M of proceeds in the prior calendar year and the current one; enrolment is required; exceeding $1M moves the developer to the standard rate for the rest of the year. Developers on the EU alternative terms may get 10%. The page does not mention a UK-specific rate. — [Apple Developer](https://developer.apple.com/app-store/small-business-program/)
- Google Play in the UK, US and EEA since 30 June 2026: 10% service fee plus 5% when Play Billing is used, for a small developer. From the earlier notes; not re-checked. — see `billing_and_tech.md` section 2, citing [Google Play Console Help](https://support.google.com/googleplay/android-developer/answer/112622?hl=en)
- AdMob payment thresholds: £60 for accounts in pounds, €70 in euros, $100 in dollars; a payment method can be selected once the balance reaches £10. Balances below the threshold roll over to the next month. — [AdMob Help, thresholds](https://support.google.com/admob/answer/2772208?hl=en-GB)

### Inferences
- Net from purchases, UK: £0.99 gem pack about £0.70; £1.99 starter about £1.41; £2.99 licence about £2.12; £3.99 pass about £2.83; £19.99 gem pack about £14.16 (price less 20% VAT, less 15%).
- Ad income is reported after the ad network's own cut, so the eCPM figures in section 1 are what the developer receives; there is no store commission on it.
- At the UK central case of about £0.0074 per daily player per day, reaching AdMob's £60 threshold in a month takes about 270 daily players. Below that, ad income arrives every few months. With several networks in mediation, each has its own threshold, so small balances can sit unpaid across networks; at launch scale that is an argument for starting with AdMob alone, or AdMob plus one, and adding more when volume justifies it.

### Gaps
- AppLovin MAX and Unity LevelPlay minimum payouts were not found.
- VAT treatment of ad income for a UK sole trader or company was not researched.
- Whether Apple applies anything other than the standard Small Business Program terms on the UK storefront in December 2026 was not confirmed beyond the programme page.
