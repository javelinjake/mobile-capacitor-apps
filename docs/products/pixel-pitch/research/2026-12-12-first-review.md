# Pixel Pitch: product review, 12 December 2026

Summary: First review (12 December): gameplay, comparisons, features, revenue and usage, from the code plus quick online research. Superseded where the deep report corrects it.

A research review, not a playthrough. Written from the code, config, spec and pacing reports at `5dc5279`, plus genre knowledge. Part 1 is from memory; Part 2 adds online research with sources. Every market number is a range, not a forecast.

## Part 1: the review

### Verdict

The game is well made, fair and deep. The main risks are outside the design:

1. **Distribution.** Football is the most crowded category on mobile and there is no licence. Without a plan to get installs, revenue will be close to nothing however good the game is.
2. **Monetisation is very gentle.** Opt-in ads only, a £3.99 pass and a £19.99 top gem pack. Gems do not buy packs (`config-shop.ts`). Players will like that; it caps income well below genre norms.
3. **Too much, too soon.** Roughly 25 systems, three currencies plus energy, and about 14 blocks on the club screen. Depth helps at month three and hurts in minute three.
4. **The match is a text report.** It works in play but is weak in a store video, and store conversion is mostly visual.

### Predicted revenue

Each install is worth about 8 to 12 active days over its life, at £0.04 to £0.10 income per daily player: **£0.30 to £0.80 per install**. Buying UK football installs costs roughly £1.50 to £4 each, so paid advertising loses money at these numbers and growth has to be organic.

| Scenario | Year-one installs | Year-one revenue |
|---|---|---|
| Quiet launch, no marketing (most likely) | 1,000 to 5,000 | £500 to £3,000 |
| Modest traction (store featuring, TikTok/Reddit, good store page) | 50,000 | £15,000 to £40,000 |
| Organic breakout (Retro Bowl style, rare) | 1m+ | £300,000 to £1m |

- **Ads:** opt-in rewarded ads capped at 11 a day (`config-ads.ts`). Expect about one view per daily player, worth around 1p. Pass holders skip ads.
- **Purchases:** expect 2 to 4% of installs to ever pay, around £8 to £15 each. The pass will carry most of it.

### Predicted usage

- **Retention, if onboarding lands:** 30 to 40% on day 1, 10 to 15% on day 7, 3 to 6% on day 30. Football managers have long tails.
- **Sessions:** 3 to 5 a day of 3 to 6 minutes. The Gauntlet adds long passive sessions (about 160 minutes a week for a casual club in `pacing-report-v12.md`).
- **Remote push is switched off** (`app.meta.ts`). For an idle game it is the biggest retention lever not in use.

### Compared with other games

| Game | What it does better | What Pixel Pitch does better |
|---|---|---|
| Top Eleven, OSM | Real opponents, visual matches, live auctions | Fairer, faster, playable offline |
| EA FC Ultimate Team | Licence, pack spectacle, spending depth | No pay-to-win pressure |
| Retro Goal, New Star Soccer | You play the football; instant charm | Far more long-term depth |
| Idle Eleven and other idle football games | One simple loop | Real squad decisions |

The niche: a fair, deep, pixel football card game that mostly plays itself. Real, but small.

### Gameplay

**Strong**

- The server decides everything, so it is hard to cheat.
- The live moment gives the player agency in an idle match.
- Chemistry and formations make the squad a real puzzle.
- The Gauntlet's stuck screen gives a clear next step.

**Weak**

- **Losing while away feels bad.** A returning club's news card can read "25 matches · 5 W · 4 D · 16 L".
- **Coins pile up late.** The engaged profile banks 1.9m unspent coins by day 365.
- **Little to spend gems on.** Refills, bench places, kits and early kick-offs will not use a 2,800-gem pack.
- **No real opponents.** Crews are the only contact with other players.

### Recommendations, most important first

1. **Soft launch with a funnel.** First-session drop-off, day-1 and day-7 retention, pass conversion, ad opt-in. Every number here is a guess until then.
2. **Stage the reveal.** One system per league or day; a shorter club screen for new clubs.
3. **Turn on push.** "Full time: you won 2–1", cup ties, the Gauntlet reset.
4. **Short pixel goal highlights.** The most for the store video.
5. **Decide the spending model on purpose.** Stay fair (a second pass tier, more cosmetics) or sell a gem pack with published odds (earns more; brings loot-box rules and a higher age rating).
6. **Social and sharing.** Friend codes, a friendly against a friend's squad, a shareable result card.
7. **A live calendar.** Weekend events and themed packs.
8. **Player attachment.** Traits, form, retirements, club legends. Squad challenges are next in the spec.
9. **Translation.** Spanish, Portuguese, German, French, Turkish. The commentary makes it costly.
10. **Children's rules.** Under-13s will come: ad consent, the UK Children's Code, the store age rating.

## Part 2: online research (12 December 2026)

Six web searches. Most sources are vendor blogs with different methods, and none had idle- or football-specific benchmarks, so these are anchors, not forecasts. Where they change Part 1, the change is stated.

### What changes

1. **Retention in Part 1 was a good game's, not a typical one's.** Cross-genre medians for 2026 are about 22 to 26% on day 1, about 4% on day 7 and under 1% to 3 or 4% on day 30. A "good" profile is 35 / 15 / 5, and simulation games average about 30 / 9 / 3 (unverified). **Plan on 25 to 32 / 6 to 10 / 2 to 4** and treat Part 1's range as the target.
2. **The closest comparison earned less per install than Part 1 assumed.** Retro Goal (pixel football, New Star Games): about $67,000 from 431,000 downloads, roughly $0.16 an install. Retro Bowl: about $3m from 3.4m downloads, roughly $0.88 an install, with no paid advertising at all. Both are tracker estimates from around 2022. **Widen income per install to £0.15 to £0.80**, which makes the modest-traction scenario £7,500 to £40,000.
3. **Selling packs for gems now has a real cost in the UK and Europe.**
   - PEGI gives a minimum age-16 rating to games with paid random items (from June 2026).
   - The ASA has enforced loot-box disclosure in store listings and ads since 26 May 2026. It covers items bought with real money or paid virtual currency, and "in-app purchases" alone is not enough.
   - The government published new research on 4 December 2026 and a four-point plan for the industry.
   - **So the fair model is also the cheaper one to run.** Before launch, check that no path leads from paid gems to a random pack (for example gems to arcade energy to tokens to a pack). If one exists, the listing needs the disclosure and the rating may rise.

### What is confirmed

- **Paid advertising does not pay back.** Sports installs cost about $2.87 on Android in the UK, $3.71 on Android in the US and $7.27 on iOS in the US (AppsFlyer, Q3 2026). All-games averages are $3 to $5 on Android and $4 to $8 on iOS. Against £0.15 to £0.80 an install, growth has to be organic.
- **Income per daily player.** Ad-only casual games make about $0.01 to $0.05; games with ads and purchases about $0.15 to $0.50. Part 1's £0.04 to £0.10 sits between, which fits opt-in ads plus a light shop.
- **Idle players do watch rewarded ads.** Idle games serve about 73 rewarded videos per user over their life (Appodeal, US Android). US rewarded video pays about $13 to $30 per thousand views. The 11-a-day cap is not the limit; opt-in rate is.
- **The pass is the right main product, and it is cheap.** A vendor figure puts pass buyers at 8 to 20% of active players against 1 to 5% for single items, with a median pass price of $9.99. Pixel Pitch's is £3.99. Typical spend per payer over 90 days is $7 to $10.

### What to do with it

1. **Test the pass at £4.99 and £5.99** in soft launch, or add a second tier. The research supports a higher price more than any other change.
2. **Audit the gem-to-pack paths** before the store listing is written.
3. **Set soft-launch pass marks:** day 1 at 30% or better, day 7 at 8% or better, pass buyers at 5% or more of weekly players. Below day 1 of 25%, fix onboarding before anything else.
4. **Plan for organic only:** store page, short video, a community (Reddit, TikTok, Discord), and store featuring. Retro Bowl is the proof it can work; Retro Goal is the proof it usually works less well for football.

### Not found

- Idle- or football-specific retention and income benchmarks (GameAnalytics, Sensor Tower or AppMagic would have them).
- A current revenue figure for Top Eleven.
- Apple's and Google's own current loot-box policies, and whether a binding UK odds-disclosure rule exists.

### Sources

- Retention: [GameAnalytics 2026 benchmarks summary](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game), [Game Growth Advisor KPI benchmarks 2026](https://gamegrowthadvisor.com/blog/2026-03-17-mobile-game-kpis-benchmarks-2026/), [Segwise retention by genre](https://segwise.ai/blog/mobile-gaming-app-user-retention-strategies.md), [Playio D1/D7/D30 benchmarks](https://blog.playio.co/d1-d7-d30-retention-benchmarks-2026)
- Income and ads: [Playio ARPDAU benchmarks](https://blog.playio.co/arpdau-benchmarks-mobile-games), [Playio eCPM benchmarks 2026](https://blog.playio.co/mobile-game-ecpm-benchmarks-2026), [Mobile Casual Benchmarks Report 2025](https://appdevelopermagazine.com/mobile-casual-benchmarks-report-2025/)
- Install costs: [AppsFlyer gaming benchmarks Q3 2026](https://www.appsflyer.com/?p=549948), [Mistplay user acquisition cost](https://business.mistplay.com/resources/user-acquisition-cost), [Adjust Gaming App Insights 2026](https://gamedevreports.substack.com/p/adjust-gaming-app-insights-report), [FoxData UA cost benchmarks 2026](https://foxdata.com/en/blogs/2026-mobile-game-user-acquisition-cost-benchmarks-how-much-should-you-spend/)
- Comparisons: [AppMagic on Retro Bowl and Retro Goal](https://appmagic.rocks/blog/retro-bowl-retro-goal), [PocketGamer.biz on Retro Bowl](https://www.pocketgamer.biz/news/77425/uk-based-new-star-games-takes-us-by-storm-with-retro-bowl/), [AppGoblin Retro Bowl](https://appgoblin.info/apps/com.newstargames.retrobowl)
- Loot boxes: [ASA enforcement notice](https://www.asa.org.uk/resource/enforcement-notice-disclosure-of-loot-boxes-in-app-stores.html), [Lewis Silkin on the ASA measures](https://www.lewissilkin.com/insights/2026/02/27/new-tough-measures-brought-in-by-the-asa-on-advertising-loot-boxes-in-the-uk-102mknq), [Osborne Clarke on PEGI 16](https://www.osborneclarke.com/insights/games-loot-boxes-get-16-plus-age-rating-europe-under-pegi-overhaul), [gov.uk loot box research](https://www.gov.uk/guidance/loot-boxes-independent-research-into-industry-led-principles), [PocketGamer.biz on the government's demands](https://www.pocketgamer.biz/uk-government-demands-stronger-loot-box-protections-for-children/)
- Spending: [Playio ARPPU and payer conversion](https://blog.playio.co/arppu-mobile-games), [MWM battle pass glossary](https://mwm.ai/glossary/battle-pass), [AppsFlyer monetisation report](https://www.appsflyer.com/resources/reports/app-marketing-monetization-report/?lang=en-US)
