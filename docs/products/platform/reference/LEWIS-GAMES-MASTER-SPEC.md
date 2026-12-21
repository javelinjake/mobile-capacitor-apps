# Lewis Games | Idle and incremental games

**Master design, research and build specification · Edition 1.0 · 16 December 2026**  
UK mobile · Portrait iOS and Android · React, TypeScript and Capacitor

Start with **Skirting Board GP**. A toy car completes a lap while the player watches. Within 24 seconds a second car joins and the player can afford a motor upgrade. A few sessions later, the crew handles familiar purchases and the player chooses how to win the next race. The test is whether they can say what they want to try on their third run.

**Reading guide.** Sections 1–5 give the consolidated build brief. Sections 6–12 preserve the research, calculations, experiments and earlier specifications. Section 13 indexes the source files. For implementation, apply sections 1–5 wherever the source material differs. For a new game, start with the review template in section 12. All page numbers within a source refer to that source's original pagination.

| Section | Contents |
|---|---|
| [1. Decisions](#1-decisions) | Scope, precedence and portfolio order |
| [2. Build contract](#2-build-contract) | Shared services, simulation, persistence and prestige |
| [3. Game briefs](#3-game-briefs) | Five distinct loops and first playable tests |
| [4. Commercial model](#4-commercial-model) | Reward design, prices, formulas and portfolio tables |
| [5. Delivery](#5-delivery) | Build instructions, release gates and acceptance tests |
| [6. Field guide](#6-field-guide) | Original concept research, worked economy and testing |
| [7. Incremental design](#7-incremental-design) | 22 comparisons, reset research, GP audit and 33 references |
| [8. Race Engineer](#8-race-engineer) | Detailed v2 product and technical baseline |
| [9. Experiments](#9-experiments) | 36 fixtures, track timings, career sensitivity and events |
| [10. Design studies](#10-design-studies) | Earlier art, rendering, performance and pacing experiments |
| [11. Business case](#11-business-case) | Acquisition, costs, UK benchmarks and launch checks |
| [12. Review template](#12-review-template) | Reusable game design worksheet |
| [13. Sources](#13-sources) | Original files and reproducibility |

## 1. Decisions

**Product direction.** Simple to start, largely automatic and enjoyable to watch. Make the first action legible, let work continue when the app closes, and give an interested player a decision with a visible outcome. No compulsory tapping, attendance schedule, purchase, login or advert. Preserve a personal history across runs. Give the player a satisfying point at which to finish.

**How to interpret this edition.** Existing decisions include the monorepo, Race Engineer art direction and free progression. The priority order, integration details, sample ledger and experiment sequence below are proposed defaults. Research observations, prototype outputs and commercial scenarios have different evidential weight. None establishes live retention or income for Lewis Games.

| Topic | Use for new work | Earlier material to keep for comparison |
|---|---|---|
| Framework | Existing React/Capacitor scaffold, TypeScript domain, Three.js for GP | Vue study, browser motion demo and Godot v1 |
| First build | GP bedroom through hallway, then test the first three career venues | Beach-first field guide remains a second prototype plan |
| GP progression | Distinguish room gates within a run from earned career venues across runs | The eight-room house and twelve-venue career are different maps |
| Prestige | Voluntary replay, cumulative productive work and achievement gates from research v1.1 | Move-count scaling and fresh per-run square roots reproduce the baseline only |
| Offline time | Full rate for up to 24 hours per absence, test 72 hours separately | No paid cap extension in the first test |
| Commerce | Free build first. Test cosmetic purchases separately from rewarded returns | Earlier ad limits, pass prices and multipliers are alternative experiments |
| Evidence | Measured prototype behaviour applies to the tested build and policy only | Mock HUD counters, films and calculator traffic are illustrative |

One audit result determines the priority. A simulated GP player returning every eight hours could finish all 35 points of research by day eight without a single local upgrade. Adding more ranks would extend that pattern. Test whether a saved setup, a different track and a useful crew decision make the garage worth revisiting.

## 2. Build contract

### Architecture and ownership

Use one independently releasable app per game. Inspect a working sibling, app metadata, workspace generators, native exports and release conventions first. The names below describe responsibilities. Reuse an existing module where possible. Extract shared code when a second game needs the same behaviour.

| Boundary | Owns | Must stay outside |
|---|---|---|
| Game core | Clock, deterministic commands, seeded random stream, event ordering, elapsed-time settlement | React, network, native plugins |
| Economy | Fixed-point amounts, bulk prices, affordability, reserves, work ledger, estimates | Venue rules and art |
| Saves | Schema migration, validation, alternating snapshots, backup and conflict previews | Store ownership derived from wallet state |
| Services | Optional sign-in, cloud revisions, consent state, feature switches, event sink | Required online boot |
| Monetisation | Product catalogue, entitlement verification, restoration and one-time bonus receipts | Direct changes to rank, medals or first clears |
| UI | Accessible sheets, settings, summaries, safe areas, input ownership and motion controls | Per-frame writes to React state |
| App | Content, activity rules, scenes, camera, balance, tutorial, goals and endings | Direct Capacitor imports |

Use `@ld/native` as the sole device boundary. Distinguish cancellation, unavailability and failure. Provide web fallbacks. Scope save keys, identifiers, products, feature flags, credentials, builds and telemetry to the correct app and environment. Keep the economy usable in a headless test. Let the renderer interpolate from snapshots and sleep when hidden.

### Shared state transition

1. Load and validate the latest committed profile. Keep the last known good copy through migration. Reject unknown newer schemas without overwriting them.
2. On foreground return, compute elapsed time once from the trusted clock and saved watermark. Pay the smaller of positive elapsed and the cap. Advance the watermark across the whole absence, including discarded time. Never move it backwards on rollback. Use monotonic time during play.
3. Settle until the next material event. Accrue work at the old rate, finish any cycles, record discoveries and first clears, apply unlocks and update crew rules in stable ID order. Recompute the rate for the remaining interval. Preserve partial work. Bulk-process identical cycles between events.
4. Serialize player commands per profile. Settle first, validate the revision, cost, cap and command ID, then apply once. Commit balance, reward receipts, event cursor and time together. On retry return the committed result. Never replay a claim because an animation was interrupted.
5. Present a short summary of time credited, gains, the best change and one useful next action. Continue is always available. Offline earnings already belong to the player.
6. On background, commit and stop drawing and timers. On cloud divergence, show both saves with time, achievement and collection differences. Preserve the unchosen branch. Never sum two histories.

Persist at minimum schema, balance and content versions, profile and run IDs, revision, watermark, local and permanent state, fractional progress, automation plan, seed and draw index, completed achievement IDs, claimed work, pending receipts and settings. Store secrets separately. Restore purchases independently. Version probability and cost changes so a replay uses a known rule set.

### Prestige without repeat farming

Separate **restart**, **bank** and **advance**. Introduce restart after a meaningful first objective. From then on allow a confirmed zero-reward restart on the current stage. Show what disappears, what remains, what is earned now and what becomes easier. Never give power, difficulty, a free car or a venue solely for pressing reset. Attach first-move perks to the qualifying achievement. Preserve productive repeats and partial credit even below a personal best.

Proposed reference implementation for a linear work track, with work in integer units and a fixed positive threshold Q per track version.

```text
earned = floor(lifetimeEligibleWork / Q)
available = earned - previouslyCredited
remainder = lifetimeEligibleWork mod Q
bankOnce = add available to wallet and set previouslyCredited to earned atomically
```

With Q = 1,500 and 3,750 eligible laps, credit two points and retain 750 laps. Ten restarts without work add zero. Another 750 eligible laps earn one more. Spending the wallet never changes previouslyCredited. If testing a curved reward, apply the curve to cumulative work and subtract prior credit. Never recalculate from zero at each restart. Keep separate ledgers when units differ. Preserve old credit during a balance migration. This example tests accounting, not final GP pricing.

For GP, use ordinary qualifying laps for repeat work, unique fixture IDs for first clears and a separate medal record for mastery. Exclude practice trials, ad bonus coins, debug skips and cosmetic purchases. A mastered task may be delegated for free. Let players turn delegation off, choose priorities and reserve cash. Make the saved plan viable while away.

Only recommend a reset when the same goal is quicker after including the rebuild. For example, 45 minutes to stay versus 8 rebuilding plus 17 racing saves 20 minutes. If a credible estimate is unavailable, show the next threshold and current rate. Never manufacture urgency.

## 3. Game briefs

| Working title | What the player watches | Decision worth coming back for | Permanent reward |
|---|---|---|---|
| Skirting Board GP | Tiny cars racing through a house | Speed, control or range for the next fixture | Garage, saved setups, crew and medals |
| Shark Tooth Bay | Shingle moving through a sorting line | Reliable volume or a seam with a missing species | Museum, best finds, charts and completed jaw |
| The Quiet Orbit | Creatures answering a signal | Which neighbours will produce a new call? | Field journal, species and calls |
| Half Past Apex | A team racing through weather and traffic | Pit now or extend the stint under a saved strategy? | Trophy cabinet, results and crew training |
| It Worked on Friday | Orders moving through a busy web studio | Which bottleneck justifies a reusable fix? | Toolkit, products and case studies |

### First playable tests

**GP.** Build the closed bedroom route and the 50-lap hallway unlock. Keep the original lap and motor calculations for comparison. Add a separate career experiment with Bedroom, Landing and Study. Start with one brief per venue, one saved setup and a two-car relay. Progress on the first qualifying finish of the designated brief, with no reset requirement. Offer replay, next venue or a free engineering trial. Show the sector that changed the result. Add the other six briefs across those venues only after the third-run test. Keep the remaining nine venues in reserve.

**Shark Tooth Bay.** Prototype one beach, a scoop, sieve, bench and persistent cabinet. Process at the slowest rate. Protect first and record specimens before selling duplicates. Make the rare-find guarantee persist through offline play. Use 20,000 gross expedition coins for the first exhibition test. Grant the first income doubling once, keyed to the exhibition achievement. Compare a player buying immediately with someone checking every five minutes. Confirm that the museum survives and that spending does not postpone the gate.

**The Quiet Orbit.** Build six creatures, three habitats and one duet. Align a wave visually, then automate scanning. Match a compatible pair to reveal a third creature. Persist scan counts, guarantee compatible visits and return a clue for an incompatible pairing. Completing a chorus unlocks the broadcast and a founding pair. Test the entire route muted, including the discovery cue.

**Half Past Apex.** Start with a fictional event, two tyre choices, a weather change and a pit rule. Simulate the same seed twice so the player can compare strategies. Resolve unattended decisions under the saved plan. After the calendar ends, convert remaining time to practice income. Season completion unlocks the inherited crew choice regardless of finishing position. Verify a missed stop never requires a midnight login.

**It Worked on Friday.** Start with the gnome shop. Publish, compress photos and watch the queue drain. Compare steady bakery traffic with a festival spike. Bound the queue, retain earned ratings and prevent offline debt. After three distinct clients reuse one fix, offer to turn it into a product. Check that the next agency can immediately use it and that repeating the same client cannot fake three deployments.

The five concepts are at different stages. GP has a technical baseline. The other four need their own balance files and playtests before production. Section 6 preserves their longer pitches, monetisation ideas and original reset designs.

## 4. Commercial model

### What the player sees

Ship the test build with no shop or ad dependency. For a later cosmetic store, try £1.99 for a theme or livery pack and £4.99 for a supporter bundle. Display the store's actual local price and describe overlap before purchase. Hide owned items, support restore and preserve free equivalents for every gameplay benefit. Model a permanent ad skip separately. Never sell the same benefit twice.

For a reviewed, eligible audience, compare a cosmetic-only variant with a **separate** return-bonus experiment. This extends the original GP specification, which excluded ads on return. Keep both switches off by default. Never place an advert between opening the app and collecting earnings. No forced, banner, opening, exit or prestige adverts. Treat unknown eligibility as off. Assess likely child access before integrating third-party services. Budget a fully ad-free build.

1. Settle the absence and save the free reward. Example copy for seven credited hours at 100 coins per hour is “Your crew earned 700 coins in 7 hours.” Show Continue first.
2. After dismissal, an eligible player can open a bonus card. Say “Watch one advert for 700 extra coins” and show the total of 1,400. No preselection, false timer or loss of the base amount.
3. Issue a one-use offer ID linked to the settled return. On verified completion grant only the extra coins. Handle interruption, duplicate callbacks, no fill, dismissal and expiry. A pass, if sold with this promise, grants the same bonus once without an ad. Suppress further prompts.
4. Proposed limits after the first earned prestige are one offer per eligible morning or evening window, at most three completed videos across all placements per UTC day and at least 15 minutes apart. Start with one per day. Use server-backed limits when available. Moving the clock must not generate extra claims. Do not rely on the player returning at particular hours.
5. Keep bonus coins out of qualifying work, first clears and prestige totals. Spending them can still speed up progression indirectly. Measure the effect. Compare no offer with 2× first, then test 5× if pacing holds. Treat 4× and 10× as sensitivity cases only.

| Total multiplier | Seven hours at 100/h | Extra credit | Equivalent total hours |
|---|---:|---:|---:|
| 1× | 700 | 0 | 7 |
| 2× | 1,400 | 700 | 14 |
| 4× | 2,800 | 2,100 | 28 |
| 5× | 3,500 | 2,800 | 35 |
| 10× | 7,000 | 6,300 | 70 |

### Return calculator reproduced

For 10,000 daily active players, 60% morning reach × 50% acceptance × 95% delivery produces 2,850 impressions. Evening reach of 30% × 40% acceptance × 95% delivery adds 1,140. At £8 per thousand delivered impressions, 3,990 per day earns **£957.60 per 30 days**. The same person can return twice. Reach already excludes pass holders from the numerator.

A separate audience of 10,000 unique non-owners seeing a £4.99 pass over 30 days at 1% conversion gives 100 sales or £499 gross. Under the portfolio deductions below that is about £353.46 before refunds and costs. One gross sale equals roughly 624 impressions at £8 eCPM, or 442 after the modelled deductions. Compare with the impressions that buyer would otherwise generate. Recalculate reach as ownership grows. Do not add these sales to another model that already counts the same buyers.

### Portfolio scenarios

The following assumptions reproduce the saved portfolio calculator. DAU means daily active users of one game. eCPM is publisher revenue per thousand delivered impressions. Percentages enter the formulas as fractions. These are stable audience scenarios with no probability attached. Zero remains possible. Months use 365/12 days.

| Per title | Low | Medium | High |
| --- | --- | --- | --- |
| Daily active players | 100 | 1000 | 10000 |
| Morning reach % | 40 | 60 | 75 |
| Morning acceptance % | 25 | 50 | 65 |
| Evening reach % | 15 | 30 | 50 |
| Evening acceptance % | 20 | 40 | 50 |
| Ad delivery % | 90 | 95 | 98 |
| Extra boost ads per player | 0.05 | 0.2 | 0.5 |
| Ad eCPM £ | 4 | 8 | 12 |
| New players per day | 20 | 100 | 300 |
| Lifetime payers % | 0.5 | 1 | 2 |
| Spend per payer £ | 3.49 | 4.49 | 4.99 |
| VAT % | 20 | 20 | 20 |
| Store fee % | 15 | 15 | 15 |
| Impressions per DAU | 0.167 | 0.599 | 1.22275 |
| Daily ads | £0.07 | £4.79 | £146.73 |
| Daily purchase proceeds | £0.25 | £3.18 | £21.21 |
| Daily receipts | £0.31 | £7.97 | £167.94 |

Daily ads = DAU × ((morning reach × acceptance + evening reach × acceptance) × delivery + extra delivered impressions per player) × eCPM / 1,000.

Daily purchase proceeds = new players per day × lifetime payer fraction × gross spend per payer ÷ (1 + assumed VAT rate) × (1 − assumed store fee). Stable cohorts allow delayed purchases by older players to offset future purchases by new arrivals. Do not apply this shortcut to a new launch.

#### Low scenario

| Games | Day | Week | Average month | Year |
| --- | --- | --- | --- | --- |
| 1 | £0.31 | £2.20 | £9.55 | £114.61 |
| 5 | £1.57 | £10.99 | £47.76 | £573.07 |
| 10 | £3.14 | £21.98 | £95.51 | £1,146.13 |
| 25 | £7.85 | £54.95 | £238.78 | £2,865.33 |
| 50 | £15.70 | £109.90 | £477.55 | £5,730.65 |
| 100 | £31.40 | £219.81 | £955.11 | £11,461.30 |

#### Medium scenario

| Games | Day | Week | Average month | Year |
| --- | --- | --- | --- | --- |
| 1 | £7.97 | £55.81 | £242.49 | £2,909.93 |
| 5 | £39.86 | £279.03 | £1,212.47 | £14,549.66 |
| 10 | £79.72 | £558.07 | £2,424.94 | £29,099.32 |
| 25 | £199.31 | £1,395.17 | £6,062.36 | £72,748.30 |
| 50 | £398.62 | £2,790.35 | £12,124.72 | £145,496.60 |
| 100 | £797.24 | £5,580.69 | £24,249.43 | £290,993.21 |

#### High scenario

| Games | Day | Week | Average month | Year |
| --- | --- | --- | --- | --- |
| 1 | £167.94 | £1,175.56 | £5,108.10 | £61,297.19 |
| 5 | £839.69 | £5,877.81 | £25,540.49 | £306,485.94 |
| 10 | £1,679.38 | £11,755.63 | £51,080.99 | £612,971.88 |
| 25 | £4,198.44 | £29,389.06 | £127,702.47 | £1,532,429.69 |
| 50 | £8,396.88 | £58,778.13 | £255,404.95 | £3,064,859.38 |
| 100 | £16,793.75 | £117,556.25 | £510,809.90 | £6,129,718.75 |

**Mixed example.** Six low, three medium and one high game produce £193.74 per day, £1,356.17 per week, £5,892.89 per average month, £70,714.66 per year. This mix is illustrative. Include failed releases in costs even when they generate no receipts.

The extra impression line assumes additional placements. Set it to zero for a return-only test. For a no-ad release, remove all ad income and re-estimate conversion without an ad-skip benefit. The high case needs 10,000 active players **per title**. A hundred such games need a million daily game users, potentially including the same people across games.

Use the install-based model in section 11 as an independent cross-check. Its £36.72 per thousand installs implies roughly 6,809 monthly installs for £250. The medium portfolio case assumes ten active days per new player at steady state (1,000 / 100), versus five in the earlier case. Different traffic, ad frequency and purchase assumptions explain the difference. Never sum the two forecasts.

**Operating contribution** = ad receipts + purchase proceeds − refunds − acquisition spend − hosting − support − content − allocated development and maintenance. Count founder time even if no money leaves the bank. Use observed cohorts and actual store reports before committing to paid traffic. Test one title's demand for three months before projecting a portfolio.

## 5. Delivery

### Build instruction for the first implementation

Read sections 1–5 and the relevant technical details in section 8. Inspect the repository's own instructions and a sibling app. Create or extend only the GP app through existing tooling. Preserve the baseline tests and add an isolated career mode. Build M1 first with local play, accessible HUD, closed track, garage, two-slot saves and the first hallway unlock. Keep the prototype comparison selectable in development. Never mix the two economies in a live profile. Do not bundle the Godot comparison, reference films or screenshots. Leave remote services, commerce and production publishing disabled. Report changed files, commands run, results and remaining device checks.

| Step | Evidence to collect before expanding |
|---|---|
| M1, playable bedroom | Real phone capture of the first 24 seconds, garage purchase, ten-lap flyover, 50-lap hallway, interruption and recovery |
| Career test | Three connected races, saved setup, optional challenge and a player explaining a third-run decision without prompting |
| M2, free game | Finish all included content without connectivity or payment. Confirm delegation reduces repeated actions. Expand venues only if the decision changes |
| M3, presentation | Profile low and high device tiers, sleep/background, heat, battery, reduced motion, large text and screen readers |
| M4, continuity | Migrate a copied legacy save, diverge two devices, restore either branch safely and prove independent purchase restoration |
| M5, optional commerce | Complete audience review, sandbox transactions, consent failure, ad kill switch and no-service paths |
| M6, release candidate | Internal builds on both platforms, licence and privacy inventory, rollback drill and support process |

### Acceptance tests for every title

- **Time parity.** Compare one long settlement with small steps across the same unlock, seeded draw and rate change. Test 30 seconds, eight hours, exactly 24 hours, 26 hours and 72 hours. Reopening immediately after a capped interval earns nothing again.
- **Economy.** Compare MAX with repeated single buys at exact cost and one unit short. Preserve fractions, reserves and non-negative balances. Verify a known large-value case and reject malformed amounts.
- **Prestige.** Ten empty restarts yield zero extra power. Split the same work ten ways. Earn the same total. Replay a first clear. It grants no duplicate. Stay below the next record and still improve. Confirm the preview matches the committed result.
- **Recovery.** Kill during save, return claim, prestige and store callback. Corrupt the newest slot. Recover a valid state and show the recovery. Restore a divergent profile without merging duplicated gains.
- **Experience.** Ask 6–10 people how the game earns, what they keep, what changed and what they would do next. Include both short visits and longer sessions. Treat interviews as diagnostic. Log unresolved confusion and rerun after changes.
- **Experiments.** Assign by eligible profile before showing an offer. Keep non-viewers in their assigned group. Predefine sample size, observation window and acceptable harm. Record first upgrade, first free prestige, second and third runs, repeated commands, day-one and day-seven return, bonus completion, receipts per 1,000 installs, restore failures and support time. Disable a variant on a verified duplicate grant, progression block or save loss.

For retention, use unique first-open profiles as the denominator and count those returning on the specified subsequent day, with one consistent day boundary. Include only mature cohorts. Compare elapsed and foreground time separately. For monetisation, distinguish offer exposure, acceptance, delivered impression, verified completion and credited reward. Do not infer completion from an impression.

### Decisions still open

Before expanding the slice, decide whether voluntary replay adds enough value to keep, whether a 72-hour allowance serves weekend players better, and what qualifies each career fixture. Before any store release, settle audience, licensed assets, name availability, device budget, final product contents and verified fees. Keep the current art and design experiments reversible.

## 6. Field guide

Original concept notes from the 12-page guide. Its proposed test order and prices are historical alternatives. See sections 1–5 for the current plan.

### 01 · Five idle games worth building

The most promising place to start is a pebble beach. Players build a sorting line, but the reason to come back is the gap in their fossil cabinet.

FIRST PROTOTYPE     /     SHARK TOOTH BAY 20m 03s 10m 02s £0

First prestige ready · Same goal after reset · Spend required

Simulated with immediate upgrades, no ads and one free 2× bonus after the first reset. These are model outputs. Real players will take different routes. See page 3.

07 · Shark Tooth Bay · Beachcombing and automation. Best first build.

08 · Skirting Board GP · Ridiculous toy cars. Best short video of a run.

09 · The Quiet Orbit · Space wildlife. Strongest reason to collect.

10 · Half Past Apex · Endurance racing. Most interesting strategy.

11 · It Worked on Friday · Web agency comedy. Smallest art budget.

**How to use this guide**

Pages 2 to 6 cover the evidence, pacing, advertising, prices and saves. Pages 7 to 11 give each concept its own playable loop. Page 12 sets out a first test. Numbers beside each title are page references. All five assume a portrait phone game for iOS and Android. The names are working titles and still need clearance.

Sources  ·  [UK trade marks](https://www.gov.uk/search-for-trademark)

### 02 · From doing to deciding

Start with a satisfying action. Let a machine take over that action, then give the player something more interesting to decide.

**What the research suggests**

Alharthi and colleagues studied 66 idle games and described a shift from playing towards planning. It is a useful design principle. The study does not establish a perfect session length, reset time or number of adverts.

| Game | What the game does | What to borrow |
| --- | --- | --- |
| Egg, Inc. | Combines research and prestige | Reveal one layer at a time |
| Idle Miner Tycoon | Managers automate work | Make the handover visible |
| Idle Planet Miner | Refines ore and upgrades a ship | Keep a permanent home |

**The opening minute**

Give one swipe an immediate result and start a small automatic income. Show a single upgrade, its price and the effect on output. Reveal the next machine when a queue appears. Let players leave immediately, even during the tutorial.

**The first few visits**

Give a returning player three things in order. Show what happened, highlight the best discovery, then offer a meaningful choice. Keep routine spending to a few taps with a buy-to-next-upgrade option. A short visit should be enough to change a plan.

**A reason to reset**

Rising prices eventually slow growth. A prestige trades temporary equipment for lasting progress. Preview the exact losses and gains, ask for confirmation, then let the player see the difference within seconds. A full catalogue or trophy room gives the game a natural finish, with optional challenges beyond it.

**A useful test for depth**

If the highlighted upgrade is always right, the player is following instructions. Offer two equally viable goals, such as a busy beach for fast income or a quiet cove for a missing tooth.

Sources  ·  [CHI 2018 study](https://doi.org/10.1145/3173574.3174195)  ·  [Egg, Inc.](https://apps.apple.com/gb/app/egg-inc/id993492744)  ·  [Idle Miner](https://apps.apple.com/gb/app/idle-miner-tycoon-mine-gold/id1116645064)  ·  [Idle Planet Miner](https://apps.apple.com/gb/app/idle-planet-miner/id1441880123)  ·  [Economy maths](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i)  ·  [Prestige maths](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii)

### 03 · Can a free player prestige?

Yes in this example. I simulated the first two runs of Shark Tooth Bay, keeping the upgrade rules identical and switching off all adverts and purchases.

| Upgrade behaviour | First run | With 2× | When first noticed* |
| --- | --- | --- | --- |
| As soon as affordable | 20m 03s | 10m 02s | 20m 03s |
| Once a minute | 21m 23s | 11m 27s | 22m 00s |
| Every five minutes | 26m 59s | 16m 17s | 30m 00s |

*The first check-in after reaching the target. Times measure elapsed time from automatic production starting. A prestige always waits for the player to confirm it.

**How the simulation works**

The scoop, sieve and sorting bench start at 1, 2 and 3 items per second. Each second, earn one coin per item through the slowest stage, multiplied by the permanent bonus. Upgrade the slowest stage as often as funds allow at each visit. Each purchase adds 3 capacity. Initial prices are 18, 32 and 55 coins. Each next price is its base × 2.1 to the power of previous purchases at that station, rounded to the nearest coin. Cap each at ten upgrades.

**Why spending never delays the goal**

Count total coins earned this expedition. At 20,000, the player can leave with one chart. At 80,000 they earn two and at 180,000 they earn three. Divide run earnings by 20,000, take the square root and round down. Only the first departure doubles income. Extra charts unlock routes and automation.

**Two minutes now, a surprise later**

Buy immediately for two minutes and close the app. The line runs at 8 coins a second and the target arrives 42m 36s after starting. Even the untouched line hits it in 5h 33m 20s, inside the proposed 24-hour offline allowance.

**The problem this model exposes**

The longest wait between upgrades is 3m 45s in the immediate-buy run. Use that time for a fossil hunt. Repeated short runs also earn charts efficiently, so reserve new species and scenery for deeper expeditions. Test both strategies before building more regions.

Sources  ·  [Economy maths](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i)  ·  [Prestige maths](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii)

### 04 · How many ads feel fair?

Start with none during the first expedition. After the first prestige, offer up to three optional videos in 24 hours, all in the decoration shop.

**What developers actually report**

The team behind Pocket Politics reported about five ad views per daily active user after expanding placements. Its core production boost allowed six videos a day. That was a commercial goal for one idle game. It says little about what players would choose if the economy offered no advantage for watching.

**Why placement matters**

In an AdMob case study, Deguci Games reported a 10% rise in average revenue per daily active user and a 5% rise in day-30 retention after adding rewarded placements at pauses in play. It is a publisher report on driving games. It does not isolate a causal effect or predict this game’s performance.

Moment · Launch rule

Start, return or prestige · No video, banner or sales prompt. Credit everything first.

Decoration shop · Show a button labelled “Watch one ad for 1 ink”.

After a reward · Wait 30 minutes. Cap all placements together at 3 per 24h.

Offline or no advert · Keep playing. Show the free way to earn the same ink.

Player hides videos · Remove all video offers until re-enabled in settings.

**How the optional reward works**

Earn one ink per four hours of normal production, including offline time. Six ink buys a standard decoration. A day away earns one decoration, even if the shop stays closed. Three videos add half a decoration. Ink cannot buy income, rare finds, prestige points or offline time.

**The trade-off to test**

Cosmetics may attract fewer views than doubling income. Test one versus three daily videos after launch. If hardly anyone cares about ink, improve what it buys before increasing the cap. Keep the free path unchanged.

Sources  ·  [Pocket Politics](https://www.kongregate.com/en/pages/from-a-dev-optimizing-ad-revenue-through-gameplay-experiences)  ·  [Deguci study](https://admob.google.com/home/resources/deguci-games-boosts-arpdau-by-10-percentage-with-rewarded-video/)  ·  [AdMob rules](https://support.google.com/admob/answer/7313578)  ·  [Kolibri bundle](https://kolibri-games.helpshift.com/hc/en/3-idle-miner-tycoon/faq/98-what-is-the-no-ads-bundle/?s=in-game-purchases)

### 05 · What should it cost?

Use pounds, show the exact contents and let people buy once. These UK iOS listings are useful reference points. They do not reveal sales volumes or willingness to pay.

| UK App Store listing | Listed product | Price |
| --- | --- | --- |
| Exponential Idle | Permanent Ad Reward | £1.99 |
| Burn Idle | Remove Ads | £2.99 |
| Idle Slayer | Slayers Starter Pack | £4.99 |
| Idle Slayer | Remove Ads | £8.99 |
| Egg, Inc. | Pro Permit | £9.99 |

**The two things I would sell**

£1.99 buys a named visual theme, such as a moonlit pier, with a matching cabinet and postcard. £4.99 buys a permanent supporter edition with a distinctive brass cabinet and the same optional ink claims without watching videos. Keep the same daily cap and cooldown. Show both previews before purchase. Allow restores.

**What I would leave out**

Skip subscriptions, mystery boxes, premium coins, pay-only managers and time skips. Give every player some attractive decorations through play. Keep paid designs outside the completion percentage. A player can finish every collection for free.

**A simple commercial sense check**

Suppose 1,000 people play daily, 20% watch an average of 1.5 paid impressions each day and the publisher earns £8 per 1,000 impressions. That gives 300 impressions a day, or £72 in 30 days. At £4 or £12 per 1,000 the result is £36 or £108. These are illustrative inputs, not UK ad rate estimates.

**One-off purchases need a different calculation**

If 15 of 1,000 new players buy at £4.99, that cohort generates £74.85 in gross spend before taxes, store fees or refunds. Count new buyers once. Do not book the same purchase again next month.

Sources  ·  [Exponential Idle](https://apps.apple.com/gb/app/exponential-idle/id1538487382)  ·  [Burn Idle](https://apps.apple.com/gb/app/burn-idle-feed-the-fire/id6828915360)  ·  [Idle Slayer](https://apps.apple.com/gb/app/idle-slayer-addictive-clicker/id1526599527)  ·  [Egg, Inc.](https://apps.apple.com/gb/app/egg-inc/id993492744)  ·  [Kolibri bundle](https://kolibri-games.helpshift.com/hc/en/3-idle-miner-tycoon/faq/98-what-is-the-no-ads-bundle/?s=in-game-purchases)

### 06 · Keep progress safe

Each of the five designs uses the same free save system. Players can start as guests, play in aeroplane mode and choose to link an account later.

**Make the offline promise specific**

Give 100% of automatic output for 24 hours, with no paid extension. Explain the cap before it matters. Freeze the chosen plan at exit, simulate completed cycles on return, and keep partial cycles. Save the new balance and the last credited time in one write. Never auto-prestige, discard a new find or require a video to collect.

**Give a useful return summary**

“Away for 8h. Your crew sorted 230,400 items. Three were new. The first chart is ready.” That example assumes a steady eight items per second. Show the discoveries first. Offer a choice to keep the run going or finish it. No missed-day penalty.

**Cloud saves across phones**

Save locally after spending, discoveries and prestige, on backgrounding and periodically during play. Queue a versioned cloud copy when linked and online. Use a common account and backend for an Android-to-iPhone move. Guest-only saves can disappear on uninstall, so show the last successful sync and a free link option.

**Protect both sides of a conflict**

Compare save revisions. If two devices have diverged, show the time, prestige count and collection on each. Let the player choose and keep a backup. The richest save may be older than a fresh prestige. Never add two offline payouts together. Restore permanent purchases separately through the store.

**UK audience decision**

Check whether children are likely to play before choosing ad and analytics tools. The UK Children’s Code can apply even to a general game. For a child-directed version I would omit third-party ads and put purchases behind a parental gate.

AdMob requires a Google-certified consent platform integrated with the IAB framework for personalised ads in the UK. Review applicable consent and store rules before release, including for non-personalised ads.

Sources  ·  [Android saves](https://developer.android.com/games/pgs/android/saved-games)  ·  [GameKit](https://developer.apple.com/documentation/gamekit/gksavedgamelistener/player(_:hasconflictingsavedgames:))  ·  [ICO scope](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/services-covered-by-this-code/)  ·  [AdMob UK](https://support.google.com/admob/answer/13554020?hl=en-GB)  ·  [Apple review](https://developer.apple.com/app-store/review/guidelines/)  ·  [Play Families](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)

### 07 · Shark Tooth Bay

A stony beach, a battered sieve and an empty museum. That little black triangle in the shingle might just be your first shark tooth.

01 Rake the shingle

02 Sort the haul

03 Fill the cabinet

“You found a 41 mm tooth. Your previous best was 38 mm.” Keep the record specimen and sell duplicates automatically.

**The first minute**

Drag a rake through a stripe of pebbles. The first pass reveals a tooth and starts a hand-built sorting line. As the sieve fills up, tap its upgrade and watch the queue clear. The cabinet keeps the first example of every species, plus the best size.

**Where the decisions come in**

Pick a patch before leaving. The busy strand gives dependable common finds. A narrow seam below the cliffs gives more chances at one missing species. Later, choose sieve sizes and pin a specimen to research. Enough searches guarantee the find.

**While the app is closed**

The line keeps running at the speed of its slowest stage. It records rare finds, sells duplicates and counts searches towards the guarantee. The best find gets its own reveal on return. Manual raking offers a closer look without being essential.

**Prestige by opening an exhibition**

At 20,000 earned coins, exhibit the haul and sail to a new cove. Local cash and machinery reset. The museum, records and charts stay. Double income once, then spend charts on new shores, automatic purchasing and targeted searches. The long-term prize is a complete fossil jaw.

**What someone might buy**

A moonlit pier, a Victorian museum interior or enamel specimen labels. Every tooth and every display slot is available through play.

**First prototype   /   low to medium effort**

Build one beach, three stations, 12 finds and a cabinet. Test whether someone opens the cabinet unprompted after their second visit. If they only buy speed, improve the reveal and clues.

### 08 · Skirting Board GP

A homemade racer rattles down a ruler, clips a slipper and lands in a cereal bowl. Somehow that is a personal best.

01 Snap on a part

02 Watch the run

03 Beat the ghost

“The biscuit tin is faster downhill. The bath sponge actually survives the landing.” The last best run stays visible as a faint rival.

**The first minute**

Release a tiny car down a stack of books. It earns applause for distance, even when it crashes. Spend that applause on rubber wheels and race your own ghost. An automatic launcher repeats the course after the first run.

**Where the decisions come in**

Start with wheels, then add a body and one ridiculous attachment. A heavy body carries momentum through carpet but struggles over a gap. A spoon wing slows the car yet helps it land. Switch between distance, airtime and safe deliveries to give odd builds a purpose.

**While the app is closed**

The launcher repeats the saved build. Calculate results from its stats and the selected course. Save the best run’s seed so the player can watch the highlight. Award parts on a progress bar, including for unsuccessful jumps.

**Prestige on moving day**

Complete the room’s three challenges, then box up the course. Track upgrades and applause reset. Keep all unlocked parts, blueprints, ghosts and trophies. The next room starts with a motorised ramp. Later rooms add garden mud and a kitchen floor with almost no grip.

**What someone might buy**

Metallic paint, a cardboard grandstand or trails of confetti. Keep wheel sizes, parts and course physics identical across skins.

**First prototype   /   medium effort**

Start with one side-on track and eight combinations. Use a simple trajectory with scripted landings. The test is whether players change a part just to see what happens next.

### 09 · The Quiet Orbit

An abandoned listening station hears a three-note whistle. Play it back and a tiny animal made of folded starlight swims out from behind a moon.

01 Tune the dish

02 Make a habitat

03 Hear the choir

A Glassfin hums a low note. A Bellbud answers an octave above. When they share a habitat their combined call attracts a third species.

**The first minute**

Slide a dial until two wave shapes line up. The first visitor settles into a habitat and generates signal. Spend it to automate tuning. Use a matching visual pattern and optional vibration so the puzzle works without sound or precise timing.

**Where the decisions come in**

Give each animal one simple trait. Some like shadow, some like heat, others answer a particular neighbour. The field journal hints at combinations. Later, arrange a small choir to unlock new calls. Each species adds a musical layer that can be muted or isolated.

**While the app is closed**

The dish scans the selected band, stores discoveries and accumulates signal. A compatible habitat guarantees a visit after enough scans. If the combination is wrong, the log supplies a clue and the animals still generate income.

**Prestige by sending out a song**

Complete a constellation’s chorus and broadcast it. Reset local signal, dishes and temporary habitat upgrades. Retain the journal, calls and discovered species. Choose a founding pair to take to the next system. New combinations change the first few minutes of the run.

**What someone might buy**

Glass habitat frames, alternate star fields and instrument sounds for existing calls. All species, songs and clue paths remain free.

**First prototype   /   content-heavy**

Make six creatures, three habitats and one mystery duet. Test the whole loop with sound muted. Each additional species needs an identifiable shape, sound and useful relationship.

### 10 · Half Past Apex

It is 2am at a fictional endurance race. Your little team is four laps down, it has started raining, and the car ahead has just pitted.

01 Call the stop

02 Set the strategy

03 See the result

“We lost 8 seconds changing tyres and made back 14 in the wet.” Give players one clear explanation for a result, even if they missed the race.

**The first minute**

One car circulates automatically. A simple tyre indicator turns amber and the player can call a stop. A fresh set means faster laps. Each lap pays the crew even if they finish last. An automatic pit rule handles every stop the player misses.

**Where the decisions come in**

Choose a short fast stint or a longer one with fewer stops. Introduce rain only after a dry race makes sense. Add driver rotation and mixed classes later. Let players compare two strategies over a replay of the same weather, with a chart showing where time was gained.

**While the app is closed**

Simulate laps under the saved pit rule. The team switches tyres in bad weather and banks results. After the last race, practice laps pay the regular base rate until the player returns. A 24-hour event can run in compressed time. No one needs to set a real alarm.

**Prestige by entering a new season**

Finish the calendar in any position. Reset the budget, championship points and current car. Keep trophies, race history and permanent crew training. Pick one inherited advantage, such as a faster pit crew or a more accurate forecast. Rotate the circuits each season.

**What someone might buy**

Original liveries, pit wall themes and helmet patterns. Use fictional circuits, teams and vehicle designs. Performance parts are all earnable.

**First prototype   /   medium to high effort**

One circuit, three opponents, two tyre types and one rain shower. A moving timing board is enough. Check whether a player can explain why an apparently slower car won.

### 11 · It Worked on Friday

Your first client sells garden gnomes. A celebrity posts a photo of one. You have a tiny server, a rapidly growing queue and a very short lunch break.

01 Ship a site

02 Survive the spike

03 Automate the fix

“The checkout is fine. Someone uploaded a 94 MB picture of a gnome.” Let the player diagnose the problem visually, without coding knowledge.

**The first minute**

Tap Publish and watch tiny parcels of traffic arrive. Every completed order earns cash. As the first queue forms, tap Compress Photos and watch it drain. A background worker now handles the next batch without help.

**Where the decisions come in**

Take the next contract from a bakery with a steady trickle of orders or a festival with one enormous ticket release. Introduce pictures, checkout and storage one at a time. Later, reuse a fix from one client across all the others. Show the real impact in orders per second.

**While the app is closed**

The last server setup processes a repeating traffic forecast. Excess visitors join a capped queue. Contracts never go into debt, expire or lose an earned rating. A highlight card shows the busiest minute and suggests the next useful improvement.

**Prestige by launching a product**

Once three clients use the same fix, turn it into a product and hand over their sites. Cash, live queues and rented servers reset. Keep your toolkit, case studies and new product. Start the next agency with that fix installed and tackle a different kind of client.

**What someone might buy**

A retro computer theme, mildly sarcastic office posters or a new desk companion. The toolkit is entirely earned. Keep all incident jokes available to free players.

**First prototype   /   lowest art effort**

Build three clients using a single queue simulation. Show it to a non-developer. If they need to understand hosting jargon to fix the queue, switch to pictures and plain English.

### 12 · The first week of testing

**Test one beach, one full reset, offline play and a permanent cabinet first.**

**1   Watch five people play without instructions**

After two minutes, ask what slows the line down and what happens if they leave. Before the first exhibition, ask what they expect to keep. If two people fear losing the museum, fix the preview.

**2   Test the return journey**

Try a 30-second interruption, an eight-hour night, a 26-hour absence, loss of signal and a clock moving backwards. Repeat a claim after an interrupted save. Try a phone with an old offline save against a newer reset on another device. Check that the player loses no discoveries and gets no duplicate payout.

**3   Measure whether the second run is worth starting**

Track first upgrade, first specimen, first return, reset preview, reset and first upgrade afterwards. Compare elapsed and active time. Check who starts a second run, who finishes and where decisions stop.

| Question | What to look at | If it goes wrong |
| --- | --- | --- |
| Is the opening clear? | First upgrade in under 60s | Show the queue sooner |
| Is a reset worthwhile? | Time back to prior output | Strengthen the carry-over |
| Is the game fair? | Every goal without ads | Fix the base economy |
| Do people come back? | Day 1 and day 7 returns | Improve the next discovery |

**4   Only then, test the shop**

Randomly assign eligible players to zero, one or three optional videos per day. Include non-viewers in each group. Compare revenue per player, free prestige rates and day-seven returns. Size the test before drawing conclusions.

**A reference point for later**

GameAnalytics reports medians of roughly 20% returning on day one and 3.8% on day seven among mobile games with at least 10,000 monthly active users. That broad sample gives context. Your own ad-free group is the better comparison.

Sources  ·  [GameAnalytics](https://www.gameanalytics.com/benchmarks-hub)

## 7. Incremental design

Research kit v1.1. The original page guide and references below belong to the 27-page design study. Its final prestige rules take precedence over earlier worked examples.

### Make every reset earn its place

A player who has proved they can build a successful team should come back as its manager. What would they choose to do differently next time?

#### The decision for Lewis Games

Keep the satisfying first climb. After that, allow the crew to repeat it. Give the player a career that survives every move, a choice of race objectives and a reason to try a different setup. Keep the option to tinker with a car at any point.

> Our strongest finding | In the current Skirting Board GP economy, a simulated player visiting every eight hours can move house on every visit, completing all permanent research by day eight without buying a single local upgrade. The system can reward skipping the garage.

#### Where to start

|Pages|Question|Use|
|---|---|---|
|2–3|What does the evidence support?|Research limits and game types|
|4–9|How do other games do it?|22 game comparisons|
|10–15|What should a reset change?|Reusable design and maths|
|16–20|What would we change in GP?|Engine audit and new career|
|21–24|How do we know it works?|UX, engineering and testing|
|25|When is a reset worthwhile?|Prestige rules for all games|
|26–27|Where is the evidence?|33 linked references|

#### A small first investment

Build three connected races, a saved setup and one optional challenge. Watch someone start again for the third time. Expand the career only when they can explain what they want to try next without a prompt.

* Scope   UK mobile first   /   React + Capacitor   /   Design proposals are testable hypotheses

### What players get from waiting

The evidence supports several ways to enjoy incremental games. It does not establish a universal reset timer, ideal multiplier or guaranteed retention curve.

#### Planning is part of playing  [01]

Alharthi and colleagues classified 66 idle games. Their analysis identifies a shift towards planning as play becomes automated. A useful design question follows. Once the machine takes over the player's previous job, what will the player decide instead?

#### A short visit can be valuable  [02, 03]

A survey of 1,972 Neko Atsume players distinguished checking frequency, time in game and two kinds of social activity. Hwang's mixed-methods work also separates platform and style of play. Track what changed on a visit alongside its length. A one-minute visit that sets up tomorrow can be successful.

#### Choice, skill and attachment  [04]

Ryan, Rigby and Przybylski linked autonomy, competence and relatedness to enjoyment and future play across four studies. For a racing game, test voluntary goals, a visible improvement against a personal record and an optional shared result. The studies do not establish that these specific features increase retention.

#### What players object to  [08, 09]

Two self-selected discussion threads suggest opposite reactions. Some players enjoy seeing the opening accelerate. Others end a session at reset or dislike having to optimise its timing. Preserve the spectacle through a skippable replay and make it safe to close immediately after confirming.

> Evidence standard | A published study supports a general observation. A manual or wiki describes a mechanic. A player comment suggests a failure to test. Only a playtest of this game can tell us whether this audience enjoys the result.

* Method   Targeted desk review, not a systematic review. No private telemetry or live game testing.

### Pick the promise before the maths

An incremental game accumulates lasting capability. An idle game can advance with little input. Decide separately whether the game simulates closed-app time.

|Style|What the player enjoys|What to protect|
|---|---|---|
|Active incremental|Solving a sequence, spending at the right moment|A new puzzle after mastery|
|Idle management|Making a plan and seeing its consequences|A useful outcome after absence|
|Hybrid|Switching between tuning and delegation|Both paths can reach the ending|
|Collection-led|Filling gaps, remembering where finds came from|Permanent ownership and targeted searches|
|Finite unfolding|Discovering what the game becomes|A conclusion before novelty runs out|

#### Choose the smallest reset

Use a local reset when a single project has reached diminishing returns. Use a whole-run reset when several connected systems need a fresh strategy. Use a new campaign only when the player gains a genuinely different role. Where nothing benefits from being rebuilt, offer continuous mastery.

#### Two players, one economy

Someone who opens the app over breakfast should leave with a plan and a credible forecast. Someone on a long train journey should be able to compare builds, run trials and chase medals without needing to stay online to protect earnings. Let the two approaches overlap.

> Product test | Write a sentence for the player returning after one night, one week and one month. If every sentence is “buy the next multiplier”, the game needs another kind of decision before it needs more levels.

* The following comparison pages separate documented mechanics from our design inferences.

### What survives the reset?

These games turn a past run into a permanent advantage. The currency chosen determines what the player is encouraged to repeat.

#### Egg, Inc.  [10]

Soul Eggs make previous farms valuable to future production. A clear lifetime total gives players a simple comparison. If a GP blueprint boosts income, show the resulting time to a recognisable corner or rival as well. A large percentage may have little impact when the actual constraint is speed.

#### AdVenture Capitalist  [17]

Angel Investors boost profit and can be sacrificed for upgrades. That creates a real opportunity cost but makes a bad purchase painful. Prototype a preview of net profit after surrendering the bonus. For a family-friendly first game, derive power from lifetime earnings and spend a separate balance.

#### Cookie Clicker  [12]

Permanent slots let selected upgrades survive ascension. Choosing what to keep gives a player authorship over the opening. In GP, allow one preferred part to start installed. If everyone selects the same part, turn it into a default and open the slot to more interesting choices.

#### Idle Planet Miner  [15]

Selling a galaxy funds rooms on a persistent mothership. The permanent place makes the exchange legible. Build a garage that visibly fills with tools. Let a player inspect a new workbench and the job it performs before moving house.

> Prototype | Offer three rewards for the same reset in separate tests. Compare a larger number, a retained tool and a visible new facility. Ask players to explain the value tomorrow, after the animation is forgotten.

### Make the old game shorter

Repeated work becomes tolerable when it becomes a system the player understands and controls. These four approaches retire different kinds of work.

#### Antimatter Dimensions  [11]

Eternity milestones carry forward earlier progress and can complete prior challenges automatically. A milestone can delete a checklist. In GP, retain garage certification after the first clear and delegate qualifying after the player has beaten it with two setups.

#### Increlution  [30, 31]

Instincts carry experience between generations. Historical developer notes also describe automation unlocks and generation history. Show the previous run alongside the current run. When the same route is repeated, move the player's attention to the first place the results diverge.

#### Idle Miner Tycoon  [16]

Prestige acts on the selected mine, rebuilding it with improved earnings. This is a useful alternative to clearing the whole account. Refit one workshop while the rest of the team continues earning. Signal which queue pauses and how much output is left.

#### Rusty's Retirement  [22]

Robots take over visible farming tasks such as watering and harvesting. This is a useful comparison even without a reset. Let mechanics appear at the bench when they inherit a job. A visible helper can communicate more than a switch buried in settings.

> Prototype | Record a video of the opening and the fifth run. Mark each identical input. Every repeated confirmation, unlock and purchase needs a reason to remain manual.

### Change the strategy

More difficult versions of the same sequence are cheap to produce. A rule change earns its place when it reverses a previously sensible decision.

#### Realm Grinder  [14]

Abdication exchanges a local economy for gems while preserving faction unlocks, completed challenges and trophies. A persistent menu of approaches gives the player something to revisit. Try a team specialising in clean corners against one built for a crowded straight.

#### Kittens Game  [18, 19]

Multiple forms of persistent knowledge survive resets. A winter challenge replaces the usual seasonal cycle, changing resource priorities. Apply this idea with a low-grip floor that changes stopping distance. Offer a practice lap and show exactly which assumptions have changed.

#### Trimps  [21]

Some challenges add Helium rewards. This gives an experienced player another reason to run familiar content. A high reward can also make the easiest profitable challenge feel compulsory. Track repeated choices and offer alternative paths to the same core unlock.

#### (the) Gnorp Apologue  [23, 24]

Sustained collection earns talent points that prestige banks. Some talents change targeting behaviour. This connects demonstrated performance to new verbs. In GP, reward reliable lap times with a team order, such as letting a faster teammate through on a straight.

> Prototype | Predict which upgrade should win on two tracks. If the same strategy is fastest on both after a rule change, inspect whether the new rule affected the bottleneck.

### When a second reset helps

An outer layer can change the scale of a decision. It also makes the player learn another currency, another loss list and another reason to wait.

#### Clicker Heroes  [13]

Transcendence sits above ascension, with Ancient Souls and Outsiders. Community advice about timing illustrates how easily optimisation can leave the game interface. Offer the expected next milestone and a safe default inside the app. Preserve a route back from an experimental build.

#### Exponential Idle  [29]

Graduation planning involves a trade between continuing, recovering and running theories that operate alongside the main game. A community guide even discusses when to stop automatic prestige. Give automation a visible stop condition so that a routine reset cannot destroy a long push.

#### Idle Slayer  [33]

Ultra Ascension opens access to Stones of Time through an upgrade. Points can shape subsequent play. An outer reward can change how active and idle time contribute. Allow reallocation when someone's daily routine changes.

#### Unnamed Space Idle  [32]

Prestige opens different ship and equipment options alongside unfolding systems. A player can change the configuration used to tackle the next obstacle. A GP equivalent would unlock team formats that change which car should lead.

> Decision for GP | Delay a second destructive reset. Use promotion to give the player team responsibilities while retaining the garage. Reconsider only after the first layer can operate unattended and a new strategic question exists.

### Give progress a memory

There are stronger reasons to come back than a faster opening. A collection, a developing character or a story can outlast the economy that produced it.

#### Magic Research  [27]

Secret storylines produce permanent changes. Discovery becomes a source of power. Let a player notice unusual tyre marks, investigate a shortcut and retain the route. Add a progressively clearer hint after unsuccessful attempts so secrets do not require a wiki.

#### NGU IDLE  [28]

Equipment, consumables, quest items and unfolding features give players multiple interests. A set of parts can offer a goal while the main race develops. Catalogue a part permanently on discovery and make duplicate handling automatic once its purpose is understood.

#### Melvor Idle  [26]

Skills, equipment and dungeons support longer projects across activities. A player can train for a future goal without sacrificing the whole character. In GP, let club projects ask for skills practised in previous houses. Show the prerequisite chain and let the player pin a target.

#### Leaf Blower Revolution  [20]

Prestige coins fund further upgrades. The physical act of clearing leaves gives even a simple economy a visible state. For a racing game, compare the look and sound of one car to a full field. Make a change in capability visible even with all number pop-ups hidden.

> Prototype | Hide the currency counter for one minute. Ask what has improved and what remains to be discovered. If the only answer is “I think it is faster”, strengthen the world, collection or goal feedback.

### Give players a reason to stop

A satisfying return starts with a good stopping point. Two useful comparisons sit at opposite ends of the attention spectrum.

#### Orb of Creation  [25]

The developer describes an active incremental puzzle built around spells and invention. The transferable lesson is to give active players a small problem with an observable result. Let them test a gear ratio on a short sector, see a ghost lap and save the better configuration. Keep the reward available without reflex play.

#### Neko Atsume  [02]

The survey suggests that checking, looking and sharing can be important parts of enjoyment. A player might open GP simply to see which cars finished and whether a favourite driver improved. Preserve a tiny race report and an optional replay beyond the claim screen.

#### Which pattern belongs where?

|Player complaint|First intervention|Useful reference|
|---|---|---|
|I click the same things|Carry forward solved work|Antimatter Dimensions|
|I cannot tell when to reset|Preview the next gain and wait|Clicker Heroes|
|I have nothing to try|Change a constraint|Kittens Game|
|I lost everything|Keep a visible home|Idle Planet Miner|
|I only have a minute|Delegate a named job|Rusty's Retirement|
|I want to stay longer|Offer an optional experiment|Orb of Creation|

> Selection rule | Choose one mechanism to remove work and one to create a decision. Launch a small test before combining more systems. Twenty-two comparisons are a menu, not a feature list.

### A contract for every reset

Before implementing a prestige currency, specify what ends, what stays, what starts automatically and what new choice becomes possible.

|Layer|Resets|Persists|New decision|
|---|---|---|---|
|Local refit|One workshop queue|Team, designs, income elsewhere|Which process to improve|
|Run or move|Course state, temporary tuning|Garage, crew rules, trophies|Which route or setup to try|
|Promotion|Completed fixture list|All mastered routines and assets|Who races which leg|
|Optional replay|Separate challenge state|Entire main save|Which constraint to accept|

#### A repeatable checklist

1. Give the player a reason to consider moving. Show the next gain, the approximate wait, the specific cost and the alternative of staying. Keep all earned progress if they decline.

2. After confirmation, start useful production immediately. Show the first permanent effect before presenting a shop. Never require the player to collect a reward before the next team starts.

3. On the next visit, compare the old and new results at the same milestone. A new course can take longer overall while the solved section takes less time.

4. Let the player revisit an old rule in a sandbox. Keep that replay separate from the career so a favourite part of the game remains available.

> Veto | If the new run demands all the same inputs in the same order, remove the reset in a test build. Compare the experience with a continuous upgrade offering the same permanent power.

* Use a reset only when the exchange or clean starting state improves a real decision.

### Price progress in time

Start with the intended time to a decision, then work backwards to a cost. Recalculate whenever a new income source or automation rule appears. [05–07]

#### Cost and production

For a first price b, growth g and k owned, the next ideal price is b × g^k. Buying n costs b × g^k × (g^n − 1) / (g − 1). When g = 1 use n × b. If the engine rounds each step, sum the rounded prices for the final quote.

At 10 credits per second, an upgrade costing 120 that adds 4 per second pays for itself in 30 seconds. A 150-credit upgrade adding 3 takes 50 seconds. If the latter unlocks a new supplier, compare the whole route to the objective.

#### Find the real constraint

With production of 80, transport of 50 and sales capacity of 65 units per minute, throughput is 50. Doubling production changes nothing immediately. Raising transport to 70 produces 65 sales. Make the queue visible and explain where the next limit lies.

#### Avoid accidental runaway growth

A machine building more machines creates accelerating output even at constant builder count. Integrate changes over elapsed time. With initial machines m, added machines per second a and yield y per machine per second, output over t is y × (m × t + a × t² / 2) for continuous growth. Discrete spawns require event boundaries.

> Regression | Test buy-one repeated against buy-max, and a single offline interval against many small steps. Compare quantities, leftover currency, unlock times and partial production. Rounding differences can alter the entire next run.

### Reward depth without forcing it

A prestige formula is an incentive. Choose the behaviour it rewards before adjusting the exponent. [07]

|Basis|What it encourages|Failure to check|
|---|---|---|
|Run output|Repeat a productive route|Shortest run becomes compulsory|
|Lifetime output delta|Make progress across runs|Old records dwarf new earnings|
|Best milestone|Reach a new frontier|Failed experiments feel empty|
|Unique objectives|Broaden the player's skills|One awkward task blocks everyone|

#### A working example

Let T be a reference target and R the run's gross output. Award floor((R/T)^a). For a = 0.5, awards 1, 2, 3 and 5 require 1, 4, 9 and 25 times T. For a = 1/3 they require 1, 8, 27 and 125 times T. Smaller exponents make later rewards more expensive.

Lifetime variant. F(x) = floor((x/T)^a). Grant F(old lifetime + new output) − F(old lifetime). Persist the credited total so retries never re-award earlier production. Pay from gross production so spending does not postpone the goal.

#### Why the first reward can dominate

At constant throughput, suppose one T takes 10 minutes and restarting costs 2. One point per 12 minutes gives 5 per hour. Two per 42 minutes gives 2.86. Three per 92 gives 1.96. A rising production rate or a unique deep objective can reverse this. Simulate both.

> GP proposal | Keep the first move simple. Offer an optional deeper medal, such as a clean overtaking challenge, alongside the normal path. Make its reward a tactic or trophy available by another route if it affects core progression.

### Retire the routine

Separate the time spent replaying a familiar section from the time spent making decisions. An automatic section can be pleasant to watch and inexpensive to skip.

#### The delegation ladder

|After the player…|Hand over…|Leave in their control|
|---|---|---|
|Buys a part|Buy to next threshold|Which part matters|
|Repeats a setup|Saved setup and one-tap apply|When to change it|
|Proves a route|Routine purchases within a budget|Priority and reserve|
|Masters a course|Automatic qualification|Optional record attempts|
|Leads a team|Routine race schedule|Line-up and tactics|

#### Give the player a brake

Every automated purchase needs an explanation, a spending limit and an off switch. A crew rule might reserve 20% of earnings for tyres, buy the cheapest qualifying motor and pause when grip becomes the constraint. Preview its next action. Preserve manual overrides until the user resumes the rule.

#### A measurable replay budget

Record mandatory repeated inputs, active seconds back to the previous mechanical state and elapsed seconds to the next new choice. Use a matched course and the same setup. Exclude optional replay viewing. If a changed course makes comparison impossible, use a standard test sector.

> Initial test limits | By the third comparable run aim for no more than half the first run's compulsory actions. By the fifth, aim for two or fewer repeated actions before a fresh choice. Treat both as design targets to challenge during testing.

### Build choices that can disagree

A meaningful tuning decision should have a plausible winner under at least two conditions. A simple calculation can reject a cosmetic choice before art production.

#### A track test with two viable builds

Assume lap time = straight distance / straight speed + corner distance / corner speed. The sprint car runs at 10 and 3 units per second. The grip car runs at 8 and 5. Ignore acceleration for this isolated test.

|Track|Distances, straight / corner|Sprint time|Grip time|
|---|---|---|---|
|Bedroom|90 / 10|12.33 s|13.25 s|
|Kitchen|40 / 60|24.00 s|17.00 s|
|Test boundary|16 / 3|2.60 s|2.60 s|

The sprint car wins above a straight-to-corner distance ratio of 16/3. Below it, grip wins. Give the player a sector preview and let them try both. A different paint colour or a uniform difficulty multiplier cannot create this reversal.

#### Now create room for judgement

For endurance add pit stops. A 12-second stop every four laps costs 3 seconds per lap over long runs. In a short final stint, exclude a stop after the finish. A slower car with a bigger battery can win a relay while losing qualifying.

> Acceptance test | Require two credible winning strategies across the first three fixtures. Then ask players to predict a new result. If they only follow a green arrow, hide the recommendation in a test and improve the sector explanation.

* This is an analytical prototype. GP's current economy uses abstract lap rates.

### Give the career an ending

Design for a satisfying campaign first. Additional depth comes from replaying a system under different constraints, collecting stories and improving records.

#### Four clocks to design separately

|Horizon|Player question|Example feedback|
|---|---|---|
|Seconds|Did my action work?|A car makes the pass|
|One visit|What do I leave running?|A team plan with an ETA|
|Several visits|What have I mastered?|A new crew rule and trophy|
|Whole campaign|What did I build?|A personalised championship replay|

#### Stop adding layers when the decision stops changing

A promotion should create a different job. Tuning a car, selecting two drivers and scheduling a championship are different decisions. Buying a second currency to buy a third currency to buy a faster motor still leaves the player doing one job.

#### Use old content in new combinations

Archive each unlocked surface, route and team rule. A challenge can combine a familiar track with a weight limit or limited pit stops. Validate reachability, score by a visible metric and give a practice option. Keep missed challenges available in a permanent library.

#### Make completion explicit

After the final cup, offer a season summary, an exportable team card and optional records. Retire currencies that have no remaining use. If new content arrives later, let players enter from the completed save. Never require them to wipe the team.

> Content budget | Keep a list of first-time decisions, retired chores and tested combinations per chapter. A chapter with no new decision should become a short victory lap or be cut.

### The current Moving Day economy

I ran the TypeScript economy supplied in Race_Engineer_Complete.zip. Its original tests passed. This audit asks what happens after the first few runs.

#### How the baseline works

The first house needs 1,500 team laps. Later targets multiply by the house number up to ten. The award is the smaller of five and floor(sqrt(laps / target)). Spending credits cannot take away a move. A closed interval pays up to 24 hours.

There are three permanent research tracks. Launch costs 6 blueprints in total, draft 14 and sponsor improvements 15. All purchases are complete at 35. A separate earnings bonus grows to 100 earned blueprints. Beyond that point spare banked blueprints have no specified use.

#### Two different measures of progress

The current motor and draft improve pace. Sponsor and track mainly increase credit yield. The move gate counts laps. Extra credits help only while a useful upgrade can still be purchased. A large income bonus can have no impact on the next move.

|Existing fixture|Time to first eligible move|
|---|---|
|No spending, house 1|28 min 25.551 s|
|Buy MAX every second, house 1|17 min 11 s|
|No spending or research, house 10|4 h 33 min 56.384 s|

#### The design risk

Three authored plans rotate. Branch preferences persist, but the spec gives the alternative routes no speed penalty. A player can make visual choices without changing their economy. Keep creative freedom and add separate scored fixtures where different routes change the result.

* Source   Supplied SPEC.md, balance.json, economy.ts, bundled tests and baseline fixtures.

### Research runs out in days

Each simulated player starts from zero, waits for the first visit, then checks at equal intervals. At each visit they move if eligible, buy research in priority order, then attempt MAX motor, sponsor and track. No purchases with real money or ads.

|Visits per day|10 moves|Tree complete|Bonus cap|Spare at day 90|
|---|---|---|---|---|
|1|Day 10|Day 9|Day 31|244|
|3|Day 4|Day 8|Day 30|247|
|8|Day 2|Day 8|Day 24|331|
|24 stress test|Day 1|Day 5|Day 13|687|

#### Change the strategy, keep three visits a day

|Minimum award|Tree complete|Moves by day 90|Earned|Spare|
|---|---|---|---|---|
|1 blueprint|Day 8|270|282|247|
|3 blueprints|Day 7|136|412|377|
|5 blueprints|Day 6|57|285|250|

Waiting for three earns the most in this comparison. Waiting for five completes research earliest. Neither extends the useful life of the tree. At one blueprint minimum, the model makes 1,095 moves and banks 1,072 unused points by day 365.

> Important limitation | Moving before buying means a fresh run has no credits. At three visits a day this policy makes zero successful local purchases. The no-local control matches it. This exposes a possible skip path. It does not show how often real players take it.

* Reproduce   audit.mjs and baseline.csv   /   6 policies × 4 visit schedules × 365 days

### Keep the garage, move the team

Keep Moving Day as a celebration. Separate it from the routine work of running a race. Returning players should find a functioning team even if they closed the app immediately after moving.

#### Three compatible activities

Career fixtures progress automatically under a saved plan. Prestige clears temporary tuning. A new venue requires a qualifying result (page 25). Earned cars, crew, presets, discoveries, medals, accessibility settings and the garage persist. Offer a choice to stay and practise.

Engineering trials are short, repeatable experiments. Compare two configurations on the same sector, then save either. A trial never consumes career resources. Let the player pause, slow down or inspect a static breakdown.

Club challenges are optional remixes. A two-car relay might restrict the squad to a shared battery. Publish fixed rules, score against a personal record and award a visible badge. Keep past events accessible.

#### What happens to blueprints?

Retain the existing research in a compatibility prototype. Once all 35 are spent, mark the workshop complete. Preserve old balances and the lifetime bonus. At 100 earned, stop advertising a power increase. Offer a separate record attempt with a medal preview. Avoid charging blueprints for routine delegation.

#### The first three earned venue changes

|Move|Work retired|New question|
|---|---|---|
|Bedroom to Landing|Rebuilding the starting setup|More speed or more grip?|
|Landing to Study|Buying the same starting parts|Shortcut or safer long route?|
|Study to Kitchen|Re-entering the route plan|Where does the surface change?|

> Migration | Copy old saves into a test profile. Keep existing balances and records. Never infer medals for skill tests the player has not attempted. Offer experienced players a skippable demonstration.

### Twelve places to learn

Each venue has a sprint, a handling trial and an endurance fixture. The 36 briefs are in chapters.csv. Build the first three venues before committing to the rest.

|Venue|New decision|Permanent benefit|
|---|---|---|
|01 Bedroom|Compare straight and corner time|Saved setup|
|02 Landing|Trade downhill speed for grip|Crew purchasing|
|03 Study|Choose distance versus difficulty|Route presets|
|04 Kitchen|Read a surface transition|Surface forecast|
|05 Lounge|Balance clearance and drag|Clearance preview|
|06 Hallway|Share a tow or pass|Team orders|
|07 Garage|Choose tyre warm-up timing|Tyre planner|
|08 Garden|Choose a battery swap point|Pit strategy|
|09 Loft|Allocate limited workshop space|Compact upgrades|
|10 Conservatory|Balance heat and recovery|Automatic cooling|
|11 Club night|Assign specialists to relay legs|Driver pairs|
|12 House cup|Combine earlier decisions|Custom championship|

#### Avoid thirty-six versions of “pick the matching icon”

A setup that wins qualifying may drain the shared battery before the relay. Allow a conservative plan to finish every race. Reward prediction, experimentation and personal improvement. Never make a correct guess mandatory to resume offline play.

> Production gate | The CSV is a content outline. Each venue still needs tuned track data, an understandable preview, a validated neutral route and player testing. Cut any venue whose lesson duplicates an earlier one.

### How long could this last?

A separate planning model tests the amount of work in 36 fixtures. It does not simulate car physics, purchases, enjoyment or retention. It assumes automatic handover between fixtures, including across venues.

#### Three checks per day, middle workload

|Plan|Chapter 3|Chapter 6|Chapter 9|Finish|
|---|---|---|---|---|
|Retune at each visit|2.0 d|11.3 d|26.7 d|48.7 d|
|Crew at 1.15×|2.0 d|12.3 d|30.7 d|56.7 d|
|Neutral at 1×|2.3 d|14.3 d|35.3 d|65.3 d|
|Always sprint|2.3 d|14.7 d|36.0 d|66.7 d|

The model assigns 0.5 to 44 base hours per fixture by venue, scaled by 1, 2 or 3. A matching specialist earns 1.4 units per hour and a mismatch earns 0.85. It cannot change until the next visit. Progress carries through boundaries. Finish means the first check after completion.

#### Check what causes the extra days

At three checks per day, retuning finishes in 25.3, 48.7 or 72.7 days as work increases. A neutral plan takes 32.7, 65.3 or 98 days. Multiplying the work creates no new decisions. Do not select the longest tuning just to claim a 90-day game.

For someone checking every three days, the middle neutral plan takes 198 days under a 24-hour cap and 66 days under a 72-hour cap. That gap comes entirely from discarded time. Test a longer allowance before considering paid extensions.

> Design risk | In the middle setting, a neutral player can clear the first three venues in one three-day absence with the longer cap. Save replayable highlights and let players opt to stop at a new venue. Test whether automatic handover hides the best moments.

* Reproduce   career.py and career.csv   /   144 combinations. All rates are assumed.

### Design the return and the exit

A player should be able to understand the situation, change one plan and leave safely. The following copy illustrates a proposed build.

> Return report | Your team finished the Landing relay. The new tyres saved 1.8 seconds in the bends. The Study is next. Your crew has started on the safe route. Compare the shortcut or keep this plan.

#### Show a useful decision

Lead with the result, the cause and the next choice. Put the full income ledger behind Details. Show a short replay on request. After a long gap, show one highlight per venue and let players revisit the lessons in their own time.

#### Make consent concrete

|Moving Day preview|Illustrative text|
|---|---|
|What changes?|Temporary tuning and this course's credits reset.|
|What stays?|Cars, saved setup, crew, trophies and blueprints.|
|What do I receive?|2 blueprints now. The third needs 7,500 more laps.|
|What happens next?|Landing qualified. Saved setup ready.|
|Actions|Move house   /   Keep racing   /   Compare setups|

The example uses 6,000 laps in house one. The next threshold is 13,500. Show an ETA only when credible. Where production changes, display an estimate and its assumptions.

#### Respect attention and accessibility

Support reduced motion, colour-independent sector labels, large touch targets and text summaries. Disable celebratory delays for repeat moves. Keep optional adverts away from basic catch-up, automation, claim buttons and reset confirmation. Validate the entire free path first.

* Never penalise a missed day, require a daily streak or hide a reset loss behind animation.

### Build one trustworthy simulation

Use the existing TypeScript economy as the reference for GP. Keep the React interface and renderer outside the simulation. Route native lifecycle and storage through @ld/native in the existing monorepo.

#### Domain boundary

|Operation|Contract|
|---|---|
|advance(state, dt)|Settle through timed events in order. Return state and a ledger.|
|quoteMove(state)|Return losses, carry-over, reward, next threshold and version.|
|commitMove(command)|Verify ID, save version and eligibility. Apply atomically once.|
|applyPlan(plan)|Validate unlocks, priorities, reserve and stop conditions.|
|explain(result)|Return causes, previous comparison and next useful choice.|

#### Time and save integrity

Persist the settled timestamp and state together. On resume, clamp negative elapsed time to zero, flag clock anomalies and apply the cap once to the whole absence. Do not reapply the unpaid interval on the next launch. Run the same event rules online and offline.

Save a recovery snapshot before a destructive move. Recheck the quote after settlement. For a changed loss list require review. Protect against double taps, a crash between save and animation, and conflicting devices. Keep both versions on a cloud conflict until resolved.

#### Numbers and performance

Use integer ticks and explicit rounding. Assert safe-integer bounds for the current model. If future values exceed them, use a serialisable large-number type with defined precision, comparisons and migration tests. Never use formatted display strings as balances. Skip directly to the next event and compare with a slow reference simulation.

> Shared package boundary | Extract timing, transaction checks and simulation fixtures first. Keep each game's award formula and content tables local until a second game proves they share the same semantics.

### Measure the work people repeat

Instrument the journey from eligibility to the first genuinely new choice. Use a pseudonymous test profile and a versioned balance ID. Avoid recording free text, player names or raw screen recordings by default.

|Metric|Definition|If it looks wrong|
|---|---|---|
|Move take-up|Eligible players moving within 24 h / eligible with full follow-up|Inspect unclear losses or weak rewards|
|Replay burden|Required repeated inputs until the next new choice, by run|Delegate a step or shorten recovery|
|Recovery ratio|Time back to matched state / previous time to that state|Split active and elapsed time|
|Strategy concentration|Largest plan share by fixture, before recommended defaults|Check for a dominant plan|
|Unused rewards|Balance with no eligible spend, by account age|Retire the reward or expose its purpose|
|Next-run engagement|Movers making a new choice within 48 h / observed movers|Check exits and return clarity|

#### Define “new” before instrumentation

Give each authored decision an ID and a rule signature. A different house colour or higher price does not create a new decision. Track voluntary experiments separately. Compare players reaching the same stage and report those who never move as a separate group.

#### A fair comparison

Randomise at profile level before first eligibility. Keep content, base rewards and notifications equal. Compare a faster manual opening against a delegated opening. Preselect one primary metric, such as a new decision by day seven per assigned profile. Report all assigned profiles, confidence intervals and segment sizes.

> Guardrails | Monitor save errors, regret after confirmation, accidental purchases, free completion and return after a break. More resets alone can mean more friction. The event dictionary is included in the kit.

### Prove the third run first

A calendar target is useful for resourcing. A player choosing to start again is stronger evidence that a mechanic deserves more content.

#### Test in three passes

1. Observe the first hour with 6–10 people across active and occasional play styles. Give them no purchase instructions. Ask what will be lost, what gets easier and what they intend to try next. Use this to discover problems, not estimate prevalence.

2. Offer accelerated saves before moves 3, 5 and 10. Ask players to beat a familiar route, then introduce one changed constraint. Record repeated actions and whether they can explain the change. Follow with a natural overnight return on their own save.

3. Run a longer unaccelerated cohort. Review days 1, 7, 30 and 90 once each group has full follow-up. Include people who stopped. Ask what they would remove and what they missed. Decide sample size using the pilot baseline and the smallest improvement worth shipping.

#### Release gates for the first slice

|Pass condition|Evidence to retain|
|---|---|
|A move cannot lose a save or pay twice|Crash, restore and duplicate-command tests|
|The opening can be delegated|Matched recordings of runs one and three|
|A new constraint changes a decision|Two winning setups and a player explanation|
|An absent player can continue|Overnight and 72-hour return tests|
|The next milestone has a purpose|An unprompted reason to play again|

> Recommendation | Fund three venues and one optional club challenge. Add the next three only if players can identify a new decision and the older tasks have become easier to manage. If they prefer continuous progress, keep the garage and drop the compulsory reset.

* Supporting files   Audit scripts, full outputs, 36 fixture ideas, event dictionary and design template.

### Let players find the right moment

Once prestige is introduced, allow unlimited voluntary resets. The reset count is a statistic. Never use it alone to award power, unlock content or increase difficulty.

#### Separate three decisions

|Question|Rule|
|---|---|
|Can I restart?|Always, after confirmation. Show zero reward explicitly. Stay on the same stage unless a new one has been earned.|
|What can I bank?|Credit productive work once. Carry partial progress across resets. No flat reset bonus, minimum payout or time spent on a menu.|
|What opens next?|Require a defined achievement, such as a first clear, a sustained production target or a new personal best above a stated threshold.|

#### Let the economy suggest the reset

As local upgrades become expensive, compare the time to the same next objective by staying versus resetting. Include rebuilding, the actual permanent upgrade the player can afford and any lost temporary advantage. If the upgrade only affects money and the constraint is speed, it may save no time at all.

Example estimates. Early on, staying takes 12 minutes and resetting takes 20. Later, the next objective takes 45 minutes by staying or 8 minutes rebuilding plus 17 minutes racing. Show the 20-minute saving. Let the player keep going for a deeper reward. Avoid countdowns and repeated prompts.

#### Protect the route out of a plateau

Let productive repeats, including eligible offline progress, earn incremental power towards the next breakthrough. A new record on every run would trap someone already stuck. A skilled player who reaches a milestone quickly earns it immediately.

> Required tests | Ten instant resets give no extra power or unlocks. Splitting identical work across ten resets never increases the payout. A repeated best cannot regrant a first clear. Confirm a player stuck below the next record can still improve.

* Applies to future builds. Pages 16–17 describe the original GP engine. Its move counter still advances the house.

### Research and reset systems

Select any entry to open its source. Numbers in brackets refer to these entries. Web sources reviewed on 16 December 2026. Individual games may change with updates.

[01 · Playing to Wait • taxonomy of 66 games](https://research.monash.edu/en/publications/playing-to-wait-a-taxonomy-of-idle-games/)

[02 · Busy doing nothing? • Neko Atsume survey](https://www.sciencedirect.com/science/article/pii/S1071581918305251)

[03 · Hwang • mixed methods thesis](https://escholarship.org/content/qt0b07v51w/qt0b07v51w.pdf#page=7)

[04 · Ryan, Rigby & Przybylski • motivation](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf#page=1)

[05 · Pecorella I • generators and cost](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i)

[06 · Pecorella II • derivative growth](https://www.gamedeveloper.com/game-platforms/the-math-of-idle-games-part-ii)

[07 · Pecorella III • prestige patterns](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii)

[08 · Player thread • objections to resets](https://www.reddit.com/r/incremental_games/comments/1v1vci6/why_do_you_hate_prestige_mechanics/)

[09 · Player thread • worthwhile resets](https://www.reddit.com/r/incremental_games/comments/15230a9)

[10 · Egg, Inc. • Prestige](https://egg-inc.fandom.com/wiki/Prestige)

[11 · Antimatter Dimensions • Eternity milestones](https://antimatter-dimensions.fandom.com/wiki/Eternity_Milestones)

[12 · Cookie Clicker • Ascension](https://cookieclicker.wiki.gg/wiki/Heavenly_Chips)

[13 · Clicker Heroes • Transcendence](https://clickerheroes.fandom.com/wiki/Transcendence)

[14 · Realm Grinder • Abdication](https://realm-grinder.fandom.com/wiki/Abdication)

[15 · Idle Planet Miner • Selling galaxies](https://idle-planet-miner.fandom.com/wiki/Selling_Galaxies)

[16 · Idle Miner Tycoon • Prestige help](https://kolibri-games.helpshift.com/hc/en/3-idle-miner-tycoon/faq/48-how-does-the-prestige-system-work/?f=can-i-save-my-game-progress-can-i-load-my-progress-from-my-old-phone&l=ru&s=account)

[17 · AdVenture Capitalist • Angel investors](https://adventure-capitalist.fandom.com/wiki/Angel_Investors)

* 01–04   Academic work     /     05–07   Developer maths     /     08–09   Community views

### Games and design examples

Select any entry to open its source. Numbers in brackets refer to these entries. Web sources reviewed on 16 December 2026. Individual games may change with updates.

[18 · Kittens Game • Reset carry-over](https://wiki.kittensgame.com/en/general-information/game-mechanics)

[19 · Kittens Game • Challenges](https://wiki.kittensgame.com/en/game-tabs/challenges)

[20 · Leaf Blower Revolution • Game description](https://store.steampowered.com/app/1468260/)

[21 · Trimps • Helium challenges](https://trimps.fandom.com/wiki/Challenges)

[22 · Rusty’s Retirement • Farm robots](https://store.steampowered.com/app/2666510/)

[23 · Gnorp Apologue • Talent points](https://gnorp.wiki.gg/wiki/Talent_Points)

[24 · Gnorp Apologue • Talents](https://gnorp.wiki.gg/wiki/Talents)

[25 · Orb of Creation • Game description](https://store.steampowered.com/app/1910680/)

[26 · Melvor Idle • Skills](https://store.steampowered.com/app/1267910/)

[27 · Magic Research • Storylines](https://store.steampowered.com/app/2311680/)

[28 · NGU IDLE • Equipment and features](https://store.steampowered.com/app/1147690/)

[29 · Exponential Idle • Graduation guide](https://exponential-idle-guides.netlify.app/guides/intro-to-grad/)

[30 · Increlution • Generations](https://store.steampowered.com/app/1593350/)

[31 · Increlution • Beta automation notes](https://steamdb.info/patchnotes/7357376/)

[32 · Unnamed Space Idle • Prestige](https://store.steampowered.com/app/2471100/)

[33 · Idle Slayer • Stones of Time](https://idleslayer.fandom.com/wiki/Stones_of_Time)

* Game sources include official listings, support pages, developer notes and community guides.

## 8. Race Engineer

**Technical baseline from the complete v2 handoff.** Use its input, art, timing, storage and QA detail. Keep the original Moving Day formula, move-based grants, related save invariants and tests confined to baseline mode. For career mode apply section 2 and version the save independently. The commercial options below are inactive by default.

### Skirting Board GP
#### Race Engineer  /  Product, design and engineering specification

v2.0 • 16 December 2026 • Portrait iOS and Android • UK English • Original fictional toys

**The pitch.** Build a miniature race circuit around the skirting boards of a house. Watch the field sweep under a bed, take a banked turn around a table leg and disappear into the next room. Buy faster motors, improve the circuit and move house to start with a better team. No driving skill, rapid tapping, required login, advert or purchase.

**What is decided.** Race Engineer is the art direction. Skirting Board GP remains the working game title. Gameplay is an idle toy racing game. All numerical balance, names, service choices, prices and delivery milestones below are proposed defaults to test. Scope is the first commercial version unless labelled later. The supplied code implements only the deterministic economy and tests. Everything else is a build requirement.

**Authority.** This specification supersedes earlier room thresholds and orange plastic art. For numbers use src/game/balance.json plus src/game/economy.ts and tests. Update all three and the tables together. The screenshot defines the look. The animation defines the intended energy. Neither defines the geometry, counters, economy or store claims.

The Race Engineer visual target is included in Race_Engineer_Complete.zip.

[Motion reference](https://chatgpt.com/library?file_id=libfile_d7cb3b0a04bc8191992f8fe7413ce6b4&account_id=personal) • 30 s • silent • illustrative only

The film has a fixed view, simplified cars, repeated traffic and sample timing data. It uses background plates with discontinuous roads. Rebuild every drivable curve, chair occluder and bridge in-engine. Remove any apparent dead ends and repeated clocks. Do not extract flat buttons or ship the reference as a live background.

#### 01 / Architecture decision

**Use the current monorepo and its existing React/Capacitor app scaffold.** The architecture supplied by the owner already covers release management, native integrations and lifecycle handling. Build one React app, one native project pair and one renderer. No extra native targets, Godot runtime or nested web export. The previous Godot implementation is an optional offline comparison in baseline/ outside the app. The TypeScript engine is the only runtime authority.

##### Application structure

    apps/skirting-board-gp/
      app.meta.ts                 generated using repo conventions
      ios/ android/               committed, managed with native:configure
      src/game/economy.ts         included pure model
      src/game/balance.json       included trusted tuning data
      tests/check.mjs             included parity checks
      src/session/                proposed clock, actions, snapshot store
      src/race/                   proposed Three.js renderer and route assets
      src/ui/                     proposed React HUD, sheets and controls
      src/integrations/           proposed glue using @ld/native
      reference/ docs/            never copy into web assets

Read docs/native.md and docs/native-release.md first. Inspect a sibling app, its actual metadata type, architecture checks, package manager and installed wrappers. Use its exact conventions. Native wrapper method names, capability keys, version pins, commands and root filters have not been inspected in the actual repo. Do not invent a parallel plugin contract. Use node apps/skirting-board-gp/tests/check.mjs from the extracted root with Node 24 or port the assertions into the existing runner if on an older Node version. Type-check against the actual workspace. Pass trusted balance data into new Economy(cfg) after validating its tuples. No state restoration from untrusted JSON without section 07 validation.

##### Runtime ownership

- Mount one Three.js WebGL canvas behind React, controlled by an imperative renderer with init, resize, render, suspend, resume and dispose. One requestAnimationFrame owner, one camera rig and a pooled set of 20 toy meshes. Keep transforms out of React state. React renders only HUD and sheets via cached immutable snapshots at up to 5 Hz and immediate command results. Keep the game session above routes. A Strict Mode remount cannot create a second session, listeners or clock. Dispose geometry, textures, controls, listeners and frame handles on final unmount.
- Use an orthographic overview with real depth and perspective cameras for follow and gantry shots. Reuse shared geometry, instanced cars where helpful and authored linework. Cap scene backing resolution separately from CSS and UI. Clipped screen overlays stay in DOM. Apply safe-area padding once. Touch events over controls must never reach the canvas. Handle context loss by suspending rendering, retaining time and rebuilding resources from state on restore. Provide an accessible static race view with full purchasing and income when WebGL is unavailable.
- One foreground session uses performance.now() deltas, carrying fractional milliseconds, plus a persisted UTC watermark for cold starts and resume. Advance on the session clock and before commands, independent of rendering. When active is lost, settle, start a bounded save, silence audio and stop frame work. Use the app-state hook through @ld/native, plus document visibility on the web. Deduplicate all transitions through one state machine. If focus returns during a write, serialise it before the one catch-up. Do not grant both wall and monotonic time for the same interval. No periodic fetch, push or background timer is needed.
- Use only @ld/native for device features, including back, keyboard, deep links, app state, storage, secure tokens, haptics, orientation, share, review, notifications, purchases and ads. Never import a plugin in app code or dynamically bypass the architecture check. Treat cancelled and unavailable as ordinary outcomes. Missing device features degrade gracefully. Use the current return types. Extend packages/native with tests, web fallback and documentation only for a proven capability gap.
- Store small versioned snapshots in two alternating Preferences keys through @ld/native. Verify actual wrapper size, persistence and readback semantics on both platforms. If saves outgrow this design, move behind a package-owned durable storage adapter. Secure storage is for credentials. The game state and verified purchases are different records. Cloud is an explicit authenticated service, never assumed to be provided by Preferences.
- Reuse existing Apple and Google sign-in and secure credential flows for optional account linking. Keep anonymous immediate play. Use RevenueCat via @ld/native for offerings, purchase, restore and customer state. Map logical products to configured entitlement IDs by environment. Use verified server events and reconciliation for cloud entitlement changes. Do not duplicate the purchase flow with raw store plugins. AdMob remains opt-in via app metadata and audience review. Start with push, ads, Capgo and low-latency audio off. Standard web audio after interaction suffices for the spike. If later enabled, optional local reminders obey quiet hours, daily caps, permissions and player settings.
- Share simulation primitives only after a second game proves the interface. Keep the native package platform-only. Never put gameplay rules in it. Suggested later shared modules cover settlement, save versioning and test vectors. Room gates, meshes, balance and UI remain game specific.

##### Native delivery and renderer decision

Configure portrait, brand sources, bundle ID, version, link domains, team and relevant permissions using app.meta.ts and brand/build.ts. Follow existing APP_ENV dev, staging and prod mapping, including .dev suffix. Use existing native:configure twice and verify the second pass has zero diff. Commit generated platform changes according to repo policy. Run existing architecture, plugin inventory, native privacy, Gradle and conditional Firebase checks. Use cap:dev:ios and cap:dev:android for iteration, changesets and release:ios / release:android for release candidates. Never edit generated platform files as the source of truth.

Do not enable OTA in the first playable. For later web-only releases verify native capability compatibility, migration and rollback first. Keep old save generations usable on downgrade. Apply updates at a settled launch boundary. Native SDKs, permissions and manifests travel through store builds. Never bypass store review.

Before commissioning all room assets, benchmark the bedroom and one extension at 1, 8 and 20 cars in release WebViews on both platforms. Compare fixed overview, camera follow and sheets. Measure idle battery, frame pacing, memory and recovery against section 09. If below target, optimise draw calls, DPR and materials, then test a baked 2D overview with directional sprites. Only revisit standalone Godot if required views still fail on intended devices and a measured native prototype improves them enough to justify replacing the existing integrations.

#### 02 / Player journey

1. Cold open straight into the bedroom with a small white #04 touring car already moving. Load local first. No sign-in wall. A quiet caption says “Each lap earns 3 credits”. The start gantry flashes once. The UI shows 0/2 team laps and a real countdown to the first payout.
2. At 12 s the first car crosses the line. Add 3 and animate one small +3 for 600 ms. At 24 s a second car joins automatically, 6 credits are available and Motor I lights up. The player can ignore it. The first Motor purchase increases every car’s rate by 5 percentage points. Show 12.00 s → 11.43 s for car 04.
3. At ten team laps install the flyover and add two cars. Reveal Track. Show “Unlock hallway” with live progress towards 50. At 42/50 the player sees the composition in the reference. The original 12,480 credits, +125/s and 850 cost are mock values. Derive every number from the engine.
4. The first door opens and a short camera pullback shows both rooms. The old circuit remains visible. The first garage choice is to pin a favourite and choose paint. No dialogue blocks payouts. At 100 laps unlock the collection catalogue. At 200 enable the full timing panel. At 500 introduce Moving Day with a read-only preview.
5. At 1,500 team laps show “Ready to move” with a review button. The player can continue forever. Nothing resets until confirmation. After the first move reveal Research, free cosmetic options and the optional store in Collection.
6. A returning player sees elapsed time paid, whole laps, credits and the furthest room opened. One tap dismisses. A smaller “Tour rooms” action steps through new rooms. Money has already been applied. No watch-to-claim.

Session design target is a satisfying 20–90 second check-in and a spectator mode worth leaving open. The best first test is to watch someone who has never played an idle game. Can they tell what earned money, where the track goes next and what is permanent?

##### Controls and input priority

Tap car → follow. Tap name/number on tower → same selection. Tap selected car → back to room. Pinch → zoom around midpoint between 0.75 and 2.2 times room fit, clamped to built bounds. One finger drag above 10 logical pixels → pan and cancel follow. End drag snaps to nearest built room only if its centre is within 12% of viewport span. Provide room arrows, zoom buttons and a Home camera so gestures are optional. No accelerometer or steering. Background tap in normal view dismisses tooltips only.

Sheets own touches inside their bounds. Priority is system dialog, confirmation, sheet, HUD, car, world. Each press has one owner until release. Back closes one layer, exits spectator, recentres, then delegates to OS. Touching a locked affordance shows the exact unlock condition. Treat purchases as press-and-release inside the same control. No hold-to-buy by default. Debounce while the command is committing.

##### Screen contract

| Surface | What is visible | Actions and edge states |
| --- | --- | --- |
| Boot | Cached bedroom linework and progress only during a real delay | Missing save → guest. Corrupt save → recovery. Network timeout never blocks |
| Live house | Balance, average credits/s, team goal, timing tower, gear, expand, contextual purchase, dock | Shortest path to useful upgrade. At cap show next room or Moving Day. No store CTA |
| Timing | Five rows plus selected car if outside top five, lap, best, gaps, S1/S2/S3 | Expand to 20 rows, sort by running order or best. Missing splits display a dash |
| Garage | Field count, body preview, car number, base/current lap, favourite, motor and sponsors | Select, follow, rename locally, fit earned body and paint. Empty slots state next gate |
| Track | Floor plan, current junction, next gate, level, credit change, branch preview | Upgrade, choose preferred branch, view room. Only authored valid joins |
| Research | Available and lifetime blueprints, three permanent projects | Show old → new, next cost, cap and disabled reason. Purchases permanent with review |
| Collection | Owned/total bodies, liveries, trails and house badges | Preview before applying. Filter owned, locked, optional shop. Exact earn conditions |
| Prestige | This house, earned award, next award, next house image and reset list | Review → explicit Move or Keep racing. Disabled until eligible. No countdown |
| Spectator | Full room, whole house, individual chase and gantry views | First tap restores HUD and consumes input. Pause camera rotation and pin car |
| Settings | Audio, display, accessibility, save status, cloud, privacy, restore, help, version | Works offline. Purchases pending and connection errors have retry states |
| Return | Time paid, milestones, credits, team laps | Continue or tour. No asset download or advert needed |
| Recovery | Local/cloud/backup summaries labelled by house, timestamp and progress | Preview, choose one, retain secondary snapshot. No automatic currency merging |

Keep five dock positions stable. On first open show Garage and Track with three subdued outlines labelled by milestones. Hide the timing table until two cars. Use small text hints instead of multiplying badges. A swipeable bottom sheet opens at 48% of available height, expands to 82%, and collapses with a button or downward drag. Reframe the race in the remaining viewport. Never zoom out until individual cars are illegible. At 82% show one cropped straight. The economy runs unchanged.

#### 03 / House, circuits and cars

Each run has one continuous two-lane route through the unlocked rooms. Every milestone is based on **aggregate completed car laps this run**. The goal bar shows total laps / next threshold, not laps in one room. Later houses use the multiplier in section 04. Gross credits, fastest laps, race positions and manual choices never gate a room.

| Gate in first house | Field | First idle arrival | What changes |
| ---: | ---: | ---: | --- |
| 0 | 1 | 0:00 | Bedroom oval under the bed and round a lamp |
| 2 | 2 | 0:24 | Blue rival joins, second pit bay and motor hint |
| 10 | 4 | 1:24 | Elevated crossover with blue support feet, track shop |
| 50 | 6 | 3:51 | Doorway, hall straight, shoes and wall sockets |
| 100 | 8 | 5:57 | Study bends around chair legs and a book tunnel |
| 200 | 10 | 9:00 | Lounge behind the sofa, remote-control bridge |
| 350 | 14 | 12:37 | Kitchen table hairpin and cereal-box chicane |
| 500 | 16 | 15:17 | Stair descent along the stringer, safety rail |
| 750 | 18 | 19:04 | Garage tool-drawer straight and tyre arch |
| 1,000 | 20 | 22:24 | Garden patio, hose loop, flowerpot final turn |
| 1,500 | 20 | 28:26 | Moving Day gantry and house postcard |

**Layout rules.** Author one Bedroom loop and seven room extension modules. Each module replaces a short bypass with an out-and-back pair. Keep the original bypass for the locked preview. Join sockets carry position, forward tangent, up normal, gauge, height and lane IDs. Snap outgoing to incoming and verify tangent difference below 2°, seam error under 1 mm in scene units. Build variants offline and bake samples. No player can disconnect a track. Show ghosted future sockets only in Track mode.

At hallway and kitchen offer A/B choices. Hall A runs low along the wall, B climbs over boots. Kitchen A passes under chairs, B banks round a bowl. A is default. Switching is free, commits on next team crossing, keeps fractional progress and has no speed penalty. Save preferred choices for the next house. Offline use the saved choice or A. No mandatory decision. Do not implement drag-and-drop, user-generated content or physics collisions for v1.

**Geometry target.** One world unit = one metre. Toy length 0.075 m, width 0.034 m, two lanes at ±0.025 m, total ribbon width 0.116 m with raised edges. Centreline radius ≥0.16 m, bridge clearance ≥0.085 m and slope ≤15°. Use a right-handed Y-up scene. For Bedroom blockout use a 3.6 × 3.2 m room, bed in rear left, lamp on right, chair near front right. Start on the lower straight, rear-right reference point S1, bed turn S2, home straight S3. Raise the inner crossover. Close the spline before adding props. Validate no body clipping along either rail at 1 cm intervals. Scale the view for readability before altering world physics.

**Reconfiguration.** Settle old route at command time. Carry progress and lap order into new layout. Swap on an 0.8 s blueprint drawing reveal, blend the camera and show the door opening. In reduced motion use an immediate cut. Coalesce multiple offline gates into one reveal. An expanded course automatically compensates pace so period stays constant. If room density makes cars too small, switch to a room camera and show the route as an inset. No fake scoring cars. An indicator on the door tells when the next car is due.

**Visual progression.** Track levels 1–3 add sector paint, illuminated arrows and speed trap. Levels 4–6 add guardrails, pit boards and a lap gantry. Levels 7–9 add timing pylons, lit kerbs and a sponsor arch. Levels 10–12 add a double-height start gate, animated gate lamps and champion chequers. Mount on pre-authored sockets. Dressing is separate from lap gates so a player who never spends still sees the whole house.

**Roster.** Stable slot numbers 04, 17, 23, 31, 08, 12, 55, 62, 09, 43, 70, 26, 38, 51, 66, 78, 82, 91, 96, 99. Even zero-based slots are sprinters, odd slots cruisers. No rarity advantage. Six original bodies, unlocked permanently at bedroom, flyover, study, kitchen, garage and first move respectively. Use a little touring saloon, wedge, rally hatch, camper van, bread-bin special and bathtub racer. Eight standard paints at each of the eight room entries including bedroom. Save each slot's preferred body and livery when it returns next run. Automatic choices derive from slot modulo unlocked items. Local nickname up to 16 graphemes, no public display or analytics. No vehicles can fail or need repairs.

#### 04 / Economy contract

Three counters. Credits buy local upgrades. Team laps open rooms. Blueprints fund permanent research. There is no fuel, hard currency, repair bill, streak loss, negative income or premium speed. Use integer arithmetic, clamp to allowed inputs and keep display rounding out of the ledger.

##### Simulation

One lap = 3,600,000 work units. Each millisecond an active slot contributes its own rate. Negative phase means queued in the pit lane. At creation set slot i to −170,000 × i. Slot 0 starts at the line. The pit delay prevents the new group starting as one. Release once phase reaches zero. The renderer can show the queue. A purchased rate takes effect after settling elapsed time at the old rate. Never reset progress.

    rate_i = (3 for even i, 2 for odd i) × (100 + 5 × motor + 10 × draft)
    lap_ms_i = 3,600,000 / rate_i                       (display only)
    total = phase_i + elapsed_ms × rate_i
    crossings = max(0, floor(total / 3,600,000))
    phase_i = total if total < 0 else total mod 3,600,000
    paid_per_lap = floor((3 + sponsor + 2 × sponsor_plus)
                         × (10 + 4 × track)
                         × (10 + min(earned,100)) / 100) + min(earned,1)
    payout = sum(crossings) × paid_per_lap
    projected_credits_per_second = paid_per_lap × 1000 × sum(active rates) / 3,600,000

HUD rate is an estimate at current pace, rounded to one decimal, not a second continuous stream. Use two decimals below 1. Display exact balances on long numbers via a details button. Use compact k/M/B grouping above 99,999 and round down for affordability. Always show full integer in the purchase sheet. No floating point balance. Cap persistent counters at 9,000,000,000,000,000 before adding in production. Treat cap as MAX and provide a move prompt. The reference model assumes trusted bounded inputs.

Example. Start at 0. At 12,000 ms slot 0 crosses, earns 3. At 24,000 ms it crosses again, balance is 6 and slot 1 has −170,000 work. Buy Motor I. Balance becomes 0, rates become 315 and 210. Slot 1 exits after 810 ms. It first scores after ceil(3,770,000 / 210) = 17,953 ms from purchase. At 20 active unmodified cars the team earns 1.3889 laps/s or 4.1667 credits/s. One additional Sponsor level takes that to 5.5556 credits/s.

**Settlement algorithm.** Snapshot the old rate. Compute how many laps all cars would finish across the remaining interval. If that reaches the next gate, binary search for the earliest whole millisecond that crosses it. Pay all simultaneous crossings together. Add to spendable credits, gross credits and team laps. Apply every gate now passed in ascending order, append new slots, reduce remaining time and repeat. After the last gate pay the entire remainder with division. Complexity is bounded by gates, field size and log elapsed time. Never loop over every offline lap. Do not discard elapsed time if a gate animation is interrupted. Never auto-buy or auto-prestige offline.

##### Local upgrades

| ID / button | Visible at | First cost | Recursive growth | Cap | Change per level |
| --- | ---: | ---: | ---: | ---: | --- |
| motor / Tune motors | 0 laps | 6 | ×1.45 | 20 | +5 percentage points to fleet pace |
| sponsor / Sign sponsor | 2 | 12 | ×1.50 | 20 | +1 base credit per car lap |
| track / Upgrade track | 10 | 45 | ×1.65 | 12 | +40 percentage points to payout factor and visible dressing |

Round each successive price half up from the previous integer. First five Motor prices 6, 9, 13, 19, 28. Sponsor 12, 18, 27, 41, 62. Track 45, 74, 122, 201, 332. Buying levels uses the sum of actual rounded prices. Bulk 1, 10, 25 or MAX (−1 in model) buys only the affordable prefix up to cap. Show actual count, total and before/after values before committing. Hide quantities with identical outcomes. Disable if zero affordable, retain view state and show time to next affordable item. If quoted cost or level changed since preview, refresh instead of charging. Spend and increment in one save transaction.

Primary action prioritises Motor I, then Track I when unlocked and affordable. Afterwards offer affordable option with shortest payback = price / incremental projected income at settled field. Ties favour motor, track then sponsor. If none affordable show nearest ETA and a visibly disabled action. Player may pin a specific upgrade. At all caps show Focus next room or Moving Day. Never show a misleading credit cost based on the concept art.

**A design risk.** Only motor and permanent draft increase lap speed. Large sponsor and track upgrades can become redundant once motors cap. Show the true benefit and allow saving. In playtests compare time spent at all caps and track choice rates before adding another currency. At cap, show optional, permanent house decals at 5k, 25k and 100k cumulative gross milestones as free automatic rewards, with no purchase action. If the later game feels empty, add more visual objectives before lengthening gates.

##### Moving Day

House number = completed moves + 1. Gate thresholds 0, 2 and 10 stay fixed. Every later gate = base × min(house number,10). Target T = 1,500 × min(house number,10). Award the largest integer n in 1…5 satisfying team laps ≥ n² × T, else zero. In the first house awards begin at 1,500 / 6,000 / 13,500 / 24,000 / 37,500. Show the next threshold and “Maximum 5” thereafter. Only total laps count. Spending cannot postpone eligibility.

1. Settle, then present “Move to House 2?” and list exactly what stays. Include current and post-move launch size and blueprint award. Cancel keeps racing.
2. On confirm acquire the profile transaction, settle again, verify expected completed move count and eligibility, include a unique command ID. If reward increased pay the higher amount. Persist previous snapshot for recovery before writing.
3. Increase bank and lifetime earned by the award. Reset coins, gross run income, team laps, elapsed run time, phases, local upgrades, room progress, temporary timing and gate state. Preserve achievements, roster unlocks, names, paint, records by layout, settings, branch preferences, lifetime earnings, blueprints, research, receipts and cloud identity.
4. Reset field to max(gate field, 1 + one if ever moved + launch level), capped at five for starting bonus only. Later gates never remove cars. The lifetime bonus is +10 percentage points per earned blueprint up to 100 and +1 flat credit once after the first move. Spending blueprints never lowers it.
5. Save atomically. Play a 1.6 s packing animation with Skip. Show the new floor plan and offer the first permanent choice. Do not replay a grant when resuming an interrupted animation.

Research prices are base + current level. All nodes visible after the first move. Launch bays costs 1/2/3, grants one more initial slot per rank. Slipstream (draft) costs 2/3/4/5, grants +10 pace points per rank. Partner network (sponsor_plus) costs 1/2/3/4/5, grants +2 base credits per lap per rank. Research changes apply immediately after settlement, persist and cannot be refunded in v1. Launch never removes an existing slot. Total spend to finish is 35. Extra bank remains visible. Avoid “new research” badges when capped.

Houses 1–3 rotate three authored floor plans, Terrace, Semi and Townhouse. Reuse modules and vary connections, furniture placements, start gantry and optional routes. After three, rotate the plans with drawing palette variants, never mirror legible text. Give a display badge after each first clear, a metallic livery at house 5 and the complete blueprint folio at 10. Beyond house 10 offer repeat runs and optional personal records at the same cap. No fabricated infinite content. After 100 earned the reward preview must explicitly show the bonus ceiling. Do not launch infinite live events in v1.

**Measured balance.** Original Godot 4.8 baseline with TypeScript parity checks in tests/check.mjs for house one. First eligible move without spending at 1,705,551 ms. Buying MAX in motor, sponsor, track order every second gives 1,031 seconds. One idle day without prestige reaches 119,128 laps and 357,384 credits. Houses 2, 5, 10 with no spend and no research reach roughly 55m33s, 2h17m19s, 4h33m56s. These are deterministic fixtures, not human retention data. A long absence can reach the five-blueprint cap. Test whether this compresses the first week too much. Do not lower offline pay to create an ad opportunity.

#### 05 / Racing presentation and timing

Use low-poly 3D geometry under a fixed orthographic Three.js OrthographicCamera for the default 2.5D view. This supports true underpasses, car following and perspective spectator mode. Start at 35° down and 45° across. Frame by projecting the eight corners of the room bounds into the safe world rectangle and adding 7% padding. Place the world under CanvasLayer UI. For slow phones have a second baked blueprint background plus directional sprites using the same centreline and depth masks. Only build this fallback if profiling warrants it.

Store a route resource with layout_id, content_version, module sockets, centreline samples, lane offsets, cumulative distances, pit pose, sectors, camera volumes, occlusion groups and prop sockets. Sample each spline by baked distance, not its raw parameter. Derive forward from neighbouring samples and right from tangent cross up. Use transported up vectors on banked turns. Blend the last sample into the first. Each lane uses its own cumulative distances. Define sector ends at 32%, 66% and 100% distance. Put visible markers exactly there.

**Rendering loop.** The state store advances using monotonic elapsed milliseconds at 5 Hz and immediately before commands. Predict display phase from the last committed state plus the time since that snapshot. The predictor cannot credit money, unlock doors or write the save. At an anticipated crossing wrap the car smoothly and reconcile on commit. Reuse a pool of 20 cars and the material instances. Wheel angle = distance / radius. Add a small bank under cornering, clamped to 5°. Cars never crash, run out of fuel or stall. No rigid-body simulation.

**Spacing and overtakes.** Start cruisers outside and sprinters inside. Check signed circular distance, including wrap-around. When catching within 2.5 body lengths and the other lane is free within three lengths either way, ease across over 0.45 s on designated straight segments. Lock lane swaps for 1.5 s and through crossings. If boxed in, use a bounded visual offset of up to half a body length and ease back before the gate. Prefer momentary ghosting to changing payouts. If congestion is frequent, lengthen the visible circuit or adjust grid staging in the next balance revision. Pick render order by world depth. Fade only outlined furniture between the camera and followed car to 20% over 160 ms. Keep bridge decks solid and show a small car-number marker while under them.

**Tower.** Maintain per-slot completed laps, phase, last crossing, current lap start, best valid lap and last two sector timestamps in a timing sidecar. Competitive order uses completed laps + phase / LAP, queued cars last, slot ID breaks ties. Label it “Running order”. It favours earlier starters, never gives prizes. Leader shows actual last complete lap. Followers show time behind at the most recent timing line both crossed for the same lap, otherwise +n laps or a dash. The header is elapsed run time. Main progress is explicitly labelled Team laps. Do not repeat the leader time as session time. Update times at 5 Hz, row order at 2 Hz, avoid reflow on every frame. Tint fastest valid sector and include a triangle so colour is optional.

For each normal settlement derive individual crossings from pre-state and delta using ceil((target_work − start_phase)/rate). Preserve time spent under each rate. If route, research speed or motor changes midlap exclude that lap from personal bests. Compare records by layout, branch and pace configuration. On offline catch-up add aggregate laps to each slot using the same per-segment payout logic, reset gaps and resume valid splits at the next line. Never simulate fake overtakes or offline records. In the supplied economy add an observer inside each settlement slice before phase mutation for this sidecar. Do not duplicate revenue calculation.

**Spectator.** Manual expand button or opt-in after 30 s without input on the plain live view. Hide overlays in 250 ms. Never enter during a sheet, accessibility focus, onboarding hint or purchase. Cycle room overview 8 s, gantry 5 s, favourite chase 7 s, next room 6 s. Prefer a room containing traffic. For chase place camera 3 car lengths behind and 1.4 above, look 2 ahead, FOV 48°, damp over 250 ms. Check segment between camera and target for occluders. Revert to room view if obstructed. No roll, shake, forced screen wake or speed requirement. One tap restores controls. Reduced motion disables auto-entry, automatic cuts, camera shake, long pans, particles and zoom transitions.

#### 06 / Art direction and asset plan

Dark navy graph paper. The house is a measured cyan line drawing, the road is solid charcoal and the only large bright shapes are the acid rails, primary action and tiny toy cars. Keep domestic proportions funny. A teddy is several cars tall. A plug socket marks the hallway apex. Eliminate generic glossy currencies, decorative neon glows, fake sponsors and heavy gradient cards.

| Token | Suggested sRGB | Use |
| --- | --- | --- |
| sheet | #031832 | Opaque background and sheet fills |
| grid | #0D3453 | 16 dp minor grid with 80 dp major subdivisions |
| construction | #4288AC | Rear furniture and hidden edges |
| keyline | #93DBFB | Foreground structures and selected wire outlines |
| asphalt | #172537 | Track, one dashed white divider |
| rail | #C7FA00 | Route rails and goal progress |
| action | #FFEC00 | One primary purchase button, dark text |
| sector | #FF9D21 | Direction arrows and S1/S2/S3 |
| paper | #F2F8FF | Text, flags, timing rules |
| negative | #FF857B | Error plus explicit text, never cosmetic urgency |

At 360 × 640 logical units inside safe area, leave 12 dp margins. Top left clock and tower width 120, height up to 126. Top right wallet, focus and settings width 208. Place the next goal below these. World spans full screen with focal zone y=120–500. Upgrade button y=508–560 with clipped 8 dp corners. Dock y=574–634, five equal cells. On short devices collapse tower to leader plus expand, then remove secondary labels before reducing touch area. For tablets cap interactive content at 540 dp centred and extend the world. Treat dp as a layout design unit, derive from actual window and OS scale. Use at least 48 × 48 logical targets, 8 dp gaps where feasible and OS safe insets. Check large fonts at 130% and 200%. Stack balance and rate, allow two-line goals and scrollable details. Expose spoken names and a list equivalent for car selection. Never announce every tick.

Use licensed condensed sans for action and tab labels, tabular monospaced digits for lap times. Suggested families Barlow Semi Condensed SemiBold and IBM Plex Mono Medium, bundle licence notices after verification. Aim for 24 dp balance, 18 dp main action, 14–16 dp body and 12 dp secondary labels. High contrast mode hides grid, strengthens outlines and removes transparent text backplates. Draw icons with a consistent 2 dp line and hard joins. Garage door, circuit, flask, album and trophy. Active item has a bottom rule and a text state.

Build room linework from authored edges or baked line textures, not every triangle. Opaque dark fill hides rear edges except deliberate construction lines. No full-screen post-process outline pass. Bake shadows into receiver textures. Cars have chamfered bodies, dark windows, cream door roundel with real slot number, small rims, stripe and contact shadow. Minimum recognisable silhouette at 28 dp. Keep outline and number readable in follow view. Use simple unshaded materials and one fake key light. Reuse meshes by colour and decals. Budget targets ≤2,500 triangles per nearby car, ≤500 far, 1×1024 car atlas and shared 2048 environment atlas per loaded floor. Profile real memory after imports.

Art checklist for v1: 8 room kits, 3 floor plans, 2 alternate branch pairs, 1 pit, 1 gantry, 12 upgrade details, 6 bodies, 8 paints, 20 number decals, 3 free house badges, 5 dock icons, focus/home/gear/sound/back/close, Blueprint and Credit symbols, 3 report postcards and variants using room art. Track artist, source, usage rights, human edits and attribution per asset. No real vehicle badges, recognisable licensed characters or copied sponsor marks.

Audio brief: soft electric motor pass-bys, plastic wheel ticks over seams, two-note lap ping, pencil stroke unlock, sheet click and a short Moving Day fanfare. Mix nearest three motors only, attenuate behind furniture. Rate-limit lap ping to one per 1.5 s. Cap simultaneous voices at eight. Separate music, racing and UI sliders. Start music low, haptics optional. Stop on suspend or audio focus loss. Support silent play with no mechanical disadvantage.

#### 07 / Application boundaries and saves

Boot → read bundled balance → recover newest valid local snapshot → settle offline once → durable checkpoint → mount House and HUD → offer return summary → sync if linked. Start a new guest instantly only if no existing saves or recovery files exist. No network gate. On entering background checkpoint and stop rendering, audio, network polling and timers. On resume calculate the gap once, then switch to monotonic foreground time. Preserve a single session clock across ad and purchase callbacks.

Scene tree proposal

    Boot
      Services (Clock, Profile, SaveStore, Platform, Sync, Commerce)
      GameSession (single writer of Economy and timing sidecar)
      Three.js scene (HouseRoot, CurveCache, FieldPool, CameraRig)
      React DOM (HUD, Dock, SheetHost, DialogHost, ToastHost)
      Audio (PassByPool, UI, Music)

Command pipeline: input → serial queue → settle → validate command against latest revision → mutate candidate copy → validate invariants → persist → publish events. Roll back candidate on failed write. The save owns state, views are disposable. No blocking HTTP in the queue. Queue platform callbacks by transaction ID. Render only immutable projections. Primary events are BalanceChanged, GateReached, FieldChanged, LayoutChanged, PurchaseApplied, ResearchApplied, MoveReady, MoveCommitted, OfflineSettled, SaveStateChanged and EntitlementsChanged. UI listeners cannot pay credits.

| Command | Required input | Failure response |
| --- | --- | --- |
| Buy | id, qty, expected_level, quoted_total | Requote, insufficient, capped, locked |
| Fit | slot, owned body and paint | Show earn condition, keep previous |
| Route | socket, branch, current layout | Queue next line or reject invalid socket |
| Research | project, expected_rank, cost | Keep bank unchanged on stale request |
| Move | command UUID, expected moves | No-op receipt if duplicate, stale preview otherwise |
| Sync | base revision, device and operation UUID, candidate | 409 conflict on divergent base |
| Restore | account and store context | Show pending until verified, do not grant twice |

##### Snapshot v1

Serialize an outer envelope, not just the Economy.s object. Use stable key order, integer times in milliseconds and schema validation before hydration. Exact initial economy fixture below. For live saves initialise timestamps with Clock and generate random profile, installation and checkpoint IDs. Keep auth tokens in OS protected storage, never in this object.

    {
      "schema": 1, "balance_version": 1,
      "profile_id": "guest-uuid", "checkpoint_id": "uuid",
      "parent_cloud_revision": 0, "local_seq": 1,
      "settled_utc_ms": 0, "last_trusted_utc_ms": 0,
      "economy": {
        "schema": 1, "moves": 0, "earned": 0, "bank": 0,
        "research": {"launch": 0, "draft": 0, "sponsor_plus": 0},
        "run": {
          "laps": 0, "coins": 0, "gross": 0, "stage": 0,
          "phase": [0], "elapsed": 0,
          "level": {"motor": 0, "sponsor": 0, "track": 0}
        }
      },
      "timing": {"slot_laps": [0], "records": {}},
      "collection": {"bodies": ["saloon"], "paints": ["chalk"], "badges": []},
      "preferences": {"favourite": 0, "hall": "A", "kitchen": "A", "fits": {}},
      "lifetime": {"laps": 0, "credits": 0},
      "pending_summary": null, "last_move_id": null
    }

Keep device quality, audio, accessibility and consent separate and local. Store verified entitlement cache separately. The server purchase ledger is independent of progress snapshots. Never let importing a save grant purchases. Do not sync raw profile nicknames if not needed. No email in gameplay state.

Validate before use: object type, schema and balance compatibility, valid known IDs, integer-only numeric values and bounds, 1–20 slots, phase in [−3,230,000,3,600,000), valid rank/level caps, nonnegative spendable ≤ gross, bank ≤ earned, earned minus bank equal to research spend, stage consistent with gates, exact field count and slot laps summing to team laps. Reject duplicate keys in server parser, oversized saves above 256 KiB and unexpected executable/resource references. Only allow known data. No object deserialisation. The model accepts trusted inputs only. Implement production validation and a migration chain before any imports. Retain pre-migration backups. A future schema must produce “Update required” and must never be replaced with an empty profile.

**Local durability.** Use two alternating @ld/native Preferences keys scoped to game, environment and profile. Write one self-contained record with an increasing sequence and checksum, then read it back and validate. Do not assume a multi-key atomic transaction. Keep previous valid generation. On boot choose highest valid sequence, never a partially written file. Checksum is not cheat protection. Save every 15 s while dirty and immediately on spending, gate, research, entitlement, move, background, summary creation and profile switch. Use a bounded asynchronous writer with a barrier for transactions. On failure show “Progress not saved”, keep last good file, retry and disable irreversible actions. If both copies fail offer authenticated cloud restore or explicit local reset with confirmation.

**Offline.** Use last trusted server offset if fresh and available, otherwise device UTC. Within a live session rely on monotonic time. For a cold load compute max(0, now − last_settled), clamp award to 86,400,000 ms. Advance the watermark to the full observed time even if only 24 hours paid. On rollback preserve the previous high-water mark, award no negative time and let foreground monotonic play continue. Reconcile clock anomalies once with server time when online. Do not punish travel or demand a login. Store the pending summary ID, settled state and watermark together. Relaunch reopens at most the summary and never re-grants. Suppress small reports below 60 seconds unless a gate was crossed. Six-hour and one-day summaries show the precise cap and time paid. No background simulation. Skip animation for old events. A paid cap is never extendable with money.

##### Cloud sync

Use a small versioned API in the existing trusted backend if suitable. A Node service with PostgreSQL and optional Directus administration fits the current stack. No privileged Directus token in the game. Support a guest on each device, explicit “Save across devices”, existing native sign-in flows via @ld/native with server verification, and recovery on iOS and Android with the same account. No silent replacement on first link. Without an account show “Saved on this device” and explain uninstall risk. Include sign-out, account deletion and recovery in Settings. Keep guest data separate when switching profiles.

Suggested routes under /v1/games/skirting-board-gp. Server derives owner from validated identity, never a submitted account ID. Validate issuer, audience, expiry and resource ownership. TLS, short-lived access tokens, rate limit by account and installation, redact logs and keep service secrets server-side.

| Route | Contract |
| --- | --- |
| GET /save | 200 snapshot, revision, server_ms, checksum, or 404 absent. ETag is revision |
| PUT /save | If-Match revision or If-None-Match * on create. Idempotency-Key UUID. Return new revision and server_ms. 409/412 if stale |
| GET /history | Recent summaries scoped to current owner. A restore writes a new revision |
| POST /entitlements/refresh | Reconcile server-side RevenueCat customer state for authenticated owner. No client-supplied grants |
| GET /entitlements | Active product IDs and verification time only |
| DELETE /account | Require recent authentication and explicit warning, return deletion status and receipt |

Tables: game_saves primary key (account,game), revision bigint, schema, payload JSONB, checksum, updated_at. save_history primary key (account,game,revision), payload and expiry. commands unique (account,game,operation_id), request_hash, stored_response. store_events unique (platform,transaction_id), product, account, verified_status, verification_time. entitlements unique (account,game,product), active, source_event. In one DB transaction lock current head, check idempotency and request hash, compare revision, validate new payload, archive old, write head and command response. A repeated ID with different input is an error. First-create race uses unique constraint. Restrict DB roles. Proposed recovery window seven days with last five heads, purge expired backups and define documented retention for purchase records separately. Verify privacy requirements before launch.

Sync local-first after meaningful changes, debounced 10 s, at most once per minute for normal progress, immediately on move or link and best-effort on suspend. Retry 2/5/15/60/300 s with jitter and honour Retry-After. Coalesce to latest unsent state, keep the same request ID only for an identical retry. If offline retain queue durably. On 401 refresh once then ask for reauthentication without stopping play. A corrupted remote never supersedes a valid local snapshot.

**Conflict example.** Phone and tablet both read revision 8. Phone moves and writes 9. Tablet offline buys a motor and submits against 8. Show both snapshots with house number, laps, permanent blueprints, last play time and new gates. Suggest the moved profile, never force the largest current coin balance. Preserve both before accepting one. Settle only the chosen timeline from its own watermark, then write against revision 9. Recheck on another conflict. No adding currencies across histories. Verified entitlements are re-fetched separately. If local is unmodified and remote is ahead, load remote first, then settle once. Do not let a delayed response overwrite newer local changes.

#### 08 / Monetisation and trust

Entire progression, every room, all research ranks, all bodies, all moves and all camera modes work without an advert, purchase or connection. Baseline commercial build ships with ads disabled until audience, privacy, platform and SDK review passes. Treat child access as a genuine possibility. Default to no behavioural advertising, no public profiles, no chat, no leaderboard, no tracking identifiers and minimal local metrics. The build must run with zero third-party analytics. Assess the UK Children's Code, target-age declarations and applicable store requirements before enabling external services. Do not rely on a marketing label to determine audience.

**Proposed optional store.** Located in Collection after first move. No pop-up on return and no currency packs. Use platform store billing for these digital goods. UK prices below are hypotheses. Render the local price returned by the storefront. Hide checkout while missing product data.

| Logical product | Example UK test | One-time entitlement |
| --- | ---: | --- |
| night_shift | £1.99 | Three cool blueprint themes with amber highlight |
| pit_liveries | £1.99 | Six original racing stripe sets |
| supporter | £4.99 | Both sets, brass number plates, instant access to optional ad previews |

If any standalone pack is already owned, hide duplicate bundle checkout and permit the remaining pack. Communicate the supporter extras before purchase. No expiring offers, loot boxes, fake discounts, forced interstitials, banners or paid prestige. All paid items cosmetic. Keep base high contrast and night comfort settings free.

State machine: unavailable → loading → ready → purchasing → pending verification → owned. Cancel returns to ready. Error retains retry. Pending transactions never grant early. RevenueCat handles the store transaction lifecycle. Authenticate its webhook, deduplicate events and reconcile customer state server-side. Redelivery grants once. Reconcile refunds and revocations, revert equipped revoked cosmetics to Chalk on next verified refresh. Never remove credits or ordinary collection items. Include Restore purchases and appropriate parental controls. Support local guest purchase recovery using the initiating platform account and verified receipt. Cross-platform cosmetics require a linked profile and platform review. Do not promise cross-store transfer without verifying policy and implementation.

**Optional rewarded video experiment.** Explicit adult-eligible opt-in only where permitted. Never initialise an ad SDK for ineligible, unknown or unreviewed audiences. Collection offers “Preview a livery for this session”, available free through the rotating demo as well. After first move, maximum 3 completed ads per UTC day, at least 15 minutes apart. No ads on boot, normal racing, prestige, settings, return, exit or after failure. Explain the exact preview before opening. On verified completion grant a single preview ID for up to 30 minutes of active play, once per nonce. Cancellation or failed fill returns to the same screen with the free alternative. The next release may omit ads entirely if the value is poor. Suppress unwanted prompts and provide a remote kill switch defaulting off. No coercive prompts to children.

**Privacy and stores.** Before release decide genuine audience and jurisdictions, minimise SDK collection, document processors and retention, complete privacy disclosures and age ratings, supply accessible privacy/support and account deletion paths, audit plugin declarations and test restore/refunds in store sandboxes. Verify applicable rules on submission day. Pricing, opt-in limits and architecture are product decisions, not legal advice or guaranteed review approval.

#### 09 / Performance, quality and measurement

Use the Three.js renderer with simple unlit materials, cap 30 fps. No permanent full-screen particles, bloom, realtime reflections, rigid bodies or per-car shadow maps. Bake grid and prop outlines. Keep only the active floor and next connectors detailed. Batch identical rails. Pool meshes and events. Use lower detail for the whole house. Keep main thread free of blocking cloud calls. Reuse arrays and avoid JSON encoding at frame rate.

| Setting | World behaviour | Simulation |
| --- | --- | --- |
| Still | Static overview on demand, refresh visibly on action or gate. Text at 1 Hz | Same clock |
| Eco | 15 fps, no trails, 0.75 resolution scale for world only | Same clock |
| Standard | 30 fps, restrained effects, full UI resolution | Same clock |
| Smooth | Optional 60 after device qualification | Same clock |
| Hidden | No intentional drawing, polling or audio | One settlement on return |

Monitor rolling frame times and supported platform thermal signals through @ld/native only if available. If absent use frame pacing as a quality signal, never label this as a measured temperature. Sustained slow frames for 10 s or elevated heat disable particles and step down one tier. Serious thermal pressure selects Eco, critical selects Still. Wait 120 s stable before stepping back towards the user's cap. Never raise quality above their setting. Do not keep the screen awake by default. Keep the HUD crisp. No claimed battery percentage until tested.

Acceptance targets, not measured results: p95 frame time ≤33.3 ms in Standard, ≤66.7 ms Eco, ≤16.7 ms qualified Smooth, no repeated UI stall over 100 ms, cold start to first race ≤4 s on reference mid-range phone, offline settlement <100 ms for one day, steady memory target under 250 MB on that phone. Capture performance in release builds with profiler disabled and separately profile regressions. Test a lower-end Android, current Pixel, older supported iPhone and recent iPhone. Run 30 min each unplugged, same brightness and temperature, three repeats, 20 cars, compare Still/Eco/Standard/Smooth. Log starting and ending charge, thermal bands, p50/p95/p99 frames, peak RAM, first vs last five minutes. Repeat with the store and ad integrations enabled on eligible test accounts. Reject sustained throttling or lower the default.

Proposed event dictionary if privacy review allows it: first_lap, upgrade_committed(kind,level), gate_reached(id,elapsed_bucket), spectator_open(source), return_summary(duration_bucket), move_review, move_complete(house,award), sync_conflict, recovery_used, purchase_result(product,outcome), quality_step(tier). Record locally until permitted. No nicknames, receipts, device ad IDs or raw save payload. Track first motor conversion, time to hallway, first and second move, return on days 1 and 7, and sessions at local caps. Segment active vs unattended progress. Compare free-player outcomes before and after enabling monetisation. Stop if completion falls materially or prompts obscure play.

#### 10 / Build sequence and definition of done

**M0 · Included.** Pure economic model, configuration and headless checks. No playable React view, artwork source meshes, production validators, platform SDK, signed app or live services. Run the Node command in section 01. No generated native folders are included.

**M1 · Vertical slice.** Mount the React app and canvas in the existing scaffold. Build orthographic bedroom with a closed two-lane loop, bed, lamp, flyover and accurate occlusion. Implement pooled toy cars, time bridge, safe-area HUD, Garage and Track sheets, one upgrade, hallway, local two-slot save, background/resume and Moving Day review. Use placeholder later-room sockets with labelled debug gates so the entire run can be tested. Add debug-only +60 s, +1 h, +24 h, reset guest, 20-car view and force thermal tier. Verify first 24 s without shortcuts. Film one actual phone. No commerce dependency.

**M2 · Complete the free loop.** Eight room modules, alternate junctions, all tiers, timing sidecar, favourites, body and paint collection, permanent research, all three floor plans, moving animation and return report. Test at least two moves on real elapsed time. Remove debug entry points in release. Require solo offline progression through the garden and a second house.

**M3 · Spectator and polish.** All cameras, zoom/room controls, audio, accessibility, tablets, backgrounds, tier fallback, replayable tour and battery matrix. Check orientation and safe area on phones and tablets. Capture real game screenshots. Get five people to play without instructions and record confusion before expanding scope.

**M4 · Cloud.** Implement validated migration, guest linking, conditional writes, conflict resolution, snapshot history, deletion and server tests. Verify airplane mode and cross-platform restore with two devices. Keep web accounts separate from native store receipts.

**M5 · Commercial.** Enable the existing RevenueCat wrapper through @ld/native only after audience review. Verify cancelled, pending, successful, restored, refunded and duplicate events. Test all progression with SDKs absent. Ads remain disabled unless approved. Remove any permanently dead buttons when a service is unavailable.

**M6 · Release.** Separate Android internal testing and TestFlight paths. CI runs headless tests, resource loading, scene smoke, licence inventory and release debug-flag scan. Android signed AAB and iOS archive use app-specific signing and monotonically increasing build numbers. Protect production publishing with manual release approval. Test update from previous build, offline boot, uninstall/restore where possible, data deletion, crash recovery and rollback. Maintain a previous compatible build and migrations. Record minimum OS, device matrix and current store SDK targets at build freeze rather than hard-coding them here.

##### QA cases beyond the bundled checks

| Test | Pass condition |
| --- | --- |
| First open, no network, no input | 3 credits at 12 s, two slots at 24 s, flyover at 84 s, hallway at 230,550 ms |
| Ten minutes split into random intervals | Same wallet, progress, levels and phases as one interval when no commands differ |
| Buy on the finish line | Pay old rate first, charge exactly once, no phase loss |
| Double-tap MAX and spam Back | One accepted quote, no negative balance, UI stays in sync |
| Gate with several simultaneous finishers | Every crossing paid once, one gate event, no retroactive newcomer laps |
| Track swap at 99% | Same phase, no extra payout, timing lap invalidated |
| Foreground 15/30/60 fps and Still | Identical elapsed time gives identical core state |
| Background, kill before summary, reopen | Same grant, pending report can reappear without payment |
| 49-hour absence | Exactly 24 h paid, remainder discarded and cannot be collected by reopening |
| Roll clock back, change zone, daylight saving | No negative credit, no repeated interval, active play continues |
| Device runs out of disk | Last valid save loads, permanent changes blocked until saved |
| Corrupt latest, both corrupt, future schema | Fallback, explicit recovery, update prompt respectively |
| Move at T−1, T, 4T, 9T, 16T, 25T | 0, 1, 2, 3, 4, 5 awards. Retry does not duplicate |
| Linked devices both offline | Preserve both, choose one, no wallet addition or purchase loss |
| Unavailable ad, revoked consent, unknown age | Zero ad dependency for all core screens |
| Offline guest with purchases | Cached verified cosmetics remain usable, checkout disabled |
| Fast switching app focus during store flow | No duplicate entitlement or double settlement |
| Maximum field under bridge | Every car follows valid path, correct occlusion, readable number on focus |
| 320 dp width, 200% text, large notch | No blocked actions. Dock and confirmation reachable by scrolling |
| Reduced motion, colour-blind and audio off | Complete run without camera motion, colour or sound dependency |
| Two consecutive moves | Lifetime assets retained and run-only state actually cleared |

No multiplayer, competitive cash economy, real-money trades, AR scanning, remote-generated layouts, chat, real brands, force-feedback steering, daily obligations, subscription or real vehicle damage in v1. Revisit only with evidence after a stable free launch.

#### 11 / Official references and handoff notes

- Internal references supplied by the owner: docs/native.md, docs/native-release.md, packages/native/src and tooling/native. Confirm against the checkout.
- [Capacitor overview](https://capacitorjs.com/docs)
- [Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/) and [Google Play billing](https://support.google.com/googleplay/android-developer/answer/10281818)
- [Google Play Families](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en-GB) and [ICO Children's Code](https://ico.org.uk/for-the-public/the-children-s-code-and-children-s-online-privacy/)

The live service choice, production signing team, exact application IDs, repository owner, target-age declaration and final store products are deliberately unresolved. They do not block M1. No native app build, hardware benchmark or user test is claimed by this handoff.

## 9. Experiments

### Career content

Each row contains three proposed briefs. The timing study uses generic workloads.

| chapter | venue | pace | control | range | lesson | permanent |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Bedroom | Straight sprint | Chair slalom | Toy train relay | See why a setup matters | Save a setup |
| 2 | Landing | Downhill launch | Banister bends | Return climb | Trade speed for grip | Auto-buy mastered parts |
| 3 | Study | Desk dash | Book chicane | Shelf shuttle | Choose a route by length | Two route presets |
| 4 | Kitchen | Tile sprint | Wet corner | Pantry run | Plan for changing surfaces | Surface forecast |
| 5 | Lounge | Sofa jump | Rug switchback | Under-sofa relay | Balance clearance against drag | Clearance preview |
| 6 | Hallway | Slipstream test | Passing drill | Team pursuit | Decide when to share a tow | Team orders |
| 7 | Garage | Cold start | Oil patch | Toolbox rally | Choose tyre warm-up timing | Tyre planner |
| 8 | Garden | Patio sprint | Gravel turn | Lawn endurance | Plan battery swaps | Pit strategy |
| 9 | Loft | Beam dash | Low tunnel | Storage circuit | Allocate limited workshop space | Compact upgrades |
| 10 | Conservatory | Sun sprint | Glass hairpin | Shade recovery | Manage heat over a stint | Auto-cooling |
| 11 | Club night | Qualifying lap | Reverse grid | Two-driver relay | Assign specialists to legs | Driver pairs |
| 12 | House cup | Time trial | Mixed-surface final | Whole-house tour | Combine three earlier lessons | Custom championship |

### Event dictionary

Local by default. Include elapsed timestamp, build, assignment, balance version and a test profile ID in controlled tests.

| event | when | fields | rule |
| --- | --- | --- | --- |
| eligible | First threshold reached in a run | run_id threshold elapsed_ms | Emit once even if crossed offline |
| quote_viewed | Player reviews a move | run_id quote_version award next_threshold | Record actual display |
| move_cancelled | Explicit keep racing | run_id award | Backgrounding is separate |
| move_committed | Atomic write succeeds | run_id move_id award earned spent balance | De-duplicate on move_id |
| recovery_complete | Matched state reached | run_id benchmark_id active_ms elapsed_ms | Exclude optional replays |
| decision_offered | Choice visible | decision_id rule_signature options | Stable authored IDs |
| decision_taken | Player chooses | decision_id rule_signature setup_id default_shown | Separate manual and automatic |
| routine_action | Repeated required input | run_id action_id mandatory | Exclude cosmetic clicks |
| automation_changed | Crew rule edited | rule_id mode reserve_band | Record override separately |
| return_summary | Resume settlement succeeds | absence_band cap_applied crossed_count | Group very long absences |
| fixture_complete | Fixture ends | fixture_id setup_id plan_mode medal | Separate practice |
| save_recovered | Backup restored | reason_code schema_version | Never upload save contents |

### Track sensitivity

Lengths are model units. Time includes stops between laps. Equal times are genuine ties.

| straight | corner | laps | sprint_seconds | grip_seconds | winner |
| --- | --- | --- | --- | --- | --- |
| 90 | 10 | 1 | 12.333 | 13.25 | sprint |
| 90 | 10 | 4 | 49.333 | 53.0 | sprint |
| 90 | 10 | 5 | 73.667 | 66.25 | grip |
| 90 | 10 | 8 | 110.667 | 106.0 | grip |
| 90 | 10 | 12 | 172.0 | 171.0 | grip |
| 40 | 60 | 1 | 24.0 | 17.0 | grip |
| 40 | 60 | 4 | 96.0 | 68.0 | grip |
| 40 | 60 | 5 | 132.0 | 85.0 | grip |
| 40 | 60 | 8 | 204.0 | 136.0 | grip |
| 40 | 60 | 12 | 312.0 | 216.0 | grip |
| 16 | 3 | 1 | 2.6 | 2.6 | tie |
| 16 | 3 | 4 | 10.4 | 10.4 | tie |
| 16 | 3 | 5 | 25.0 | 13.0 | grip |
| 16 | 3 | 8 | 32.8 | 20.8 | grip |
| 16 | 3 | 12 | 55.2 | 43.2 | grip |

### Career sensitivity

All 144 scenarios. Read each finish as the first scheduled visit after completion. Times are days. A third of a visit per day means one visit every three days.

Numbers are displayed to five decimal places at most.

| Plan | Visits/day | Scale | Cap h | Ch 1 | Ch 3 | Ch 6 | Ch 9 | Finish | Briefs D30 | Days lost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pace | 0.33333 | 1 | 24 | 3 | 6 | 24 | 54 | 102 | 20 | 68 |
| control | 0.33333 | 1 | 24 | 3 | 6 | 24 | 54 | 102 | 20 | 68 |
| range | 0.33333 | 1 | 24 | 3 | 6 | 24 | 54 | 102 | 20 | 68 |
| adapt | 0.33333 | 1 | 24 | 3 | 6 | 24 | 51 | 90 | 20 | 60 |
| neutral | 0.33333 | 1 | 24 | 3 | 6 | 24 | 54 | 99 | 20 | 66 |
| coach | 0.33333 | 1 | 24 | 3 | 3 | 21 | 48 | 87 | 22 | 58 |
| pace | 1 | 1 | 24 | 1 | 2 | 8 | 18 | 34 | 34 | 0 |
| control | 1 | 1 | 24 | 1 | 2 | 8 | 18 | 34 | 34 | 0 |
| range | 1 | 1 | 24 | 1 | 2 | 8 | 18 | 34 | 34 | 0 |
| adapt | 1 | 1 | 24 | 1 | 2 | 8 | 17 | 30 | 36 | 0 |
| neutral | 1 | 1 | 24 | 1 | 2 | 8 | 18 | 33 | 34 | 0 |
| coach | 1 | 1 | 24 | 1 | 1 | 7 | 16 | 29 | 36 | 0 |
| pace | 3 | 1 | 24 | 0.33 | 1.33 | 7.33 | 18 | 33.33 | 34 | 0 |
| control | 3 | 1 | 24 | 0.33 | 1.33 | 7.33 | 18 | 33.33 | 34 | 0 |
| range | 3 | 1 | 24 | 0.33 | 1.33 | 7.33 | 18 | 33.33 | 34 | 0 |
| adapt | 3 | 1 | 24 | 0.33 | 1.33 | 6 | 14 | 25.33 | 36 | 0 |
| neutral | 3 | 1 | 24 | 0.33 | 1.33 | 7.33 | 17.67 | 32.67 | 34 | 0 |
| coach | 3 | 1 | 24 | 0.33 | 1 | 6.33 | 15.33 | 28.33 | 36 | 0 |
| pace | 8 | 1 | 24 | 0.12 | 1.12 | 7.25 | 18 | 33.38 | 34 | 0 |
| control | 8 | 1 | 24 | 0.12 | 1.12 | 7.25 | 18 | 33.38 | 34 | 0 |
| range | 8 | 1 | 24 | 0.12 | 1.12 | 7.25 | 18 | 33.38 | 34 | 0 |
| adapt | 8 | 1 | 24 | 0.12 | 1 | 5.5 | 13.38 | 24.25 | 36 | 0 |
| neutral | 8 | 1 | 24 | 0.12 | 1.12 | 7.12 | 17.62 | 32.62 | 34 | 0 |
| coach | 8 | 1 | 24 | 0.12 | 1 | 6.25 | 15.38 | 28.38 | 36 | 0 |
| pace | 0.33333 | 1 | 72 | 3 | 3 | 9 | 18 | 36 | 34 | 0 |
| control | 0.33333 | 1 | 72 | 3 | 3 | 9 | 18 | 36 | 34 | 0 |
| range | 0.33333 | 1 | 72 | 3 | 3 | 9 | 18 | 36 | 34 | 0 |
| adapt | 0.33333 | 1 | 72 | 3 | 3 | 9 | 21 | 36 | 33 | 0 |
| neutral | 0.33333 | 1 | 72 | 3 | 3 | 9 | 18 | 33 | 34 | 0 |
| coach | 0.33333 | 1 | 72 | 3 | 3 | 9 | 18 | 30 | 36 | 0 |
| pace | 1 | 1 | 72 | 1 | 2 | 8 | 18 | 34 | 34 | 0 |
| control | 1 | 1 | 72 | 1 | 2 | 8 | 18 | 34 | 34 | 0 |
| range | 1 | 1 | 72 | 1 | 2 | 8 | 18 | 34 | 34 | 0 |
| adapt | 1 | 1 | 72 | 1 | 2 | 8 | 17 | 30 | 36 | 0 |
| neutral | 1 | 1 | 72 | 1 | 2 | 8 | 18 | 33 | 34 | 0 |
| coach | 1 | 1 | 72 | 1 | 1 | 7 | 16 | 29 | 36 | 0 |
| pace | 3 | 1 | 72 | 0.33 | 1.33 | 7.33 | 18 | 33.33 | 34 | 0 |
| control | 3 | 1 | 72 | 0.33 | 1.33 | 7.33 | 18 | 33.33 | 34 | 0 |
| range | 3 | 1 | 72 | 0.33 | 1.33 | 7.33 | 18 | 33.33 | 34 | 0 |
| adapt | 3 | 1 | 72 | 0.33 | 1.33 | 6 | 14 | 25.33 | 36 | 0 |
| neutral | 3 | 1 | 72 | 0.33 | 1.33 | 7.33 | 17.67 | 32.67 | 34 | 0 |
| coach | 3 | 1 | 72 | 0.33 | 1 | 6.33 | 15.33 | 28.33 | 36 | 0 |
| pace | 8 | 1 | 72 | 0.12 | 1.12 | 7.25 | 18 | 33.38 | 34 | 0 |
| control | 8 | 1 | 72 | 0.12 | 1.12 | 7.25 | 18 | 33.38 | 34 | 0 |
| range | 8 | 1 | 72 | 0.12 | 1.12 | 7.25 | 18 | 33.38 | 34 | 0 |
| adapt | 8 | 1 | 72 | 0.12 | 1 | 5.5 | 13.38 | 24.25 | 36 | 0 |
| neutral | 8 | 1 | 72 | 0.12 | 1.12 | 7.12 | 17.62 | 32.62 | 34 | 0 |
| coach | 8 | 1 | 72 | 0.12 | 1 | 6.25 | 15.38 | 28.38 | 36 | 0 |
| pace | 0.33333 | 2 | 24 | 3 | 9 | 45 | 108 | 201 | 15 | 134 |
| control | 0.33333 | 2 | 24 | 3 | 9 | 45 | 108 | 201 | 15 | 134 |
| range | 0.33333 | 2 | 24 | 3 | 9 | 45 | 108 | 201 | 15 | 134 |
| adapt | 0.33333 | 2 | 24 | 3 | 6 | 36 | 87 | 159 | 16 | 106 |
| neutral | 0.33333 | 2 | 24 | 3 | 9 | 45 | 108 | 198 | 15 | 132 |
| coach | 0.33333 | 2 | 24 | 3 | 6 | 39 | 93 | 171 | 16 | 114 |
| pace | 1 | 2 | 24 | 1 | 3 | 15 | 36 | 67 | 25 | 0 |
| control | 1 | 2 | 24 | 1 | 3 | 15 | 36 | 67 | 24 | 0 |
| range | 1 | 2 | 24 | 1 | 3 | 15 | 36 | 67 | 24 | 0 |
| adapt | 1 | 2 | 24 | 1 | 2 | 12 | 29 | 53 | 27 | 0 |
| neutral | 1 | 2 | 24 | 1 | 3 | 15 | 36 | 66 | 25 | 0 |
| coach | 1 | 2 | 24 | 1 | 2 | 13 | 31 | 57 | 26 | 0 |
| pace | 3 | 2 | 24 | 0.33 | 2.33 | 14.67 | 36 | 66.67 | 25 | 0 |
| control | 3 | 2 | 24 | 0.33 | 2.33 | 14.67 | 36 | 66.67 | 24 | 0 |
| range | 3 | 2 | 24 | 0.33 | 2.33 | 14.67 | 36 | 66.67 | 24 | 0 |
| adapt | 3 | 2 | 24 | 0.33 | 2 | 11.33 | 26.67 | 48.67 | 28 | 0 |
| neutral | 3 | 2 | 24 | 0.33 | 2.33 | 14.33 | 35.33 | 65.33 | 25 | 0 |
| coach | 3 | 2 | 24 | 0.33 | 2 | 12.33 | 30.67 | 56.67 | 26 | 0 |
| pace | 8 | 2 | 24 | 0.25 | 2.25 | 14.5 | 36 | 66.62 | 25 | 0 |
| control | 8 | 2 | 24 | 0.25 | 2.25 | 14.5 | 36 | 66.62 | 24 | 0 |
| range | 8 | 2 | 24 | 0.25 | 2.25 | 14.5 | 36 | 66.62 | 24 | 0 |
| adapt | 8 | 2 | 24 | 0.25 | 1.75 | 10.62 | 25.88 | 47.38 | 28 | 0 |
| neutral | 8 | 2 | 24 | 0.12 | 2.12 | 14.12 | 35.12 | 65.12 | 25 | 0 |
| coach | 8 | 2 | 24 | 0.12 | 1.88 | 12.38 | 30.62 | 56.75 | 26 | 0 |
| pace | 0.33333 | 2 | 72 | 3 | 3 | 15 | 36 | 69 | 25 | 0 |
| control | 0.33333 | 2 | 72 | 3 | 3 | 15 | 36 | 69 | 24 | 0 |
| range | 0.33333 | 2 | 72 | 3 | 3 | 15 | 36 | 69 | 24 | 0 |
| adapt | 0.33333 | 2 | 72 | 3 | 3 | 15 | 39 | 66 | 24 | 0 |
| neutral | 0.33333 | 2 | 72 | 3 | 3 | 15 | 36 | 66 | 25 | 0 |
| coach | 0.33333 | 2 | 72 | 3 | 3 | 15 | 33 | 57 | 26 | 0 |
| pace | 1 | 2 | 72 | 1 | 3 | 15 | 36 | 67 | 25 | 0 |
| control | 1 | 2 | 72 | 1 | 3 | 15 | 36 | 67 | 24 | 0 |
| range | 1 | 2 | 72 | 1 | 3 | 15 | 36 | 67 | 24 | 0 |
| adapt | 1 | 2 | 72 | 1 | 2 | 12 | 29 | 53 | 27 | 0 |
| neutral | 1 | 2 | 72 | 1 | 3 | 15 | 36 | 66 | 25 | 0 |
| coach | 1 | 2 | 72 | 1 | 2 | 13 | 31 | 57 | 26 | 0 |
| pace | 3 | 2 | 72 | 0.33 | 2.33 | 14.67 | 36 | 66.67 | 25 | 0 |
| control | 3 | 2 | 72 | 0.33 | 2.33 | 14.67 | 36 | 66.67 | 24 | 0 |
| range | 3 | 2 | 72 | 0.33 | 2.33 | 14.67 | 36 | 66.67 | 24 | 0 |
| adapt | 3 | 2 | 72 | 0.33 | 2 | 11.33 | 26.67 | 48.67 | 28 | 0 |
| neutral | 3 | 2 | 72 | 0.33 | 2.33 | 14.33 | 35.33 | 65.33 | 25 | 0 |
| coach | 3 | 2 | 72 | 0.33 | 2 | 12.33 | 30.67 | 56.67 | 26 | 0 |
| pace | 8 | 2 | 72 | 0.25 | 2.25 | 14.5 | 36 | 66.62 | 25 | 0 |
| control | 8 | 2 | 72 | 0.25 | 2.25 | 14.5 | 36 | 66.62 | 24 | 0 |
| range | 8 | 2 | 72 | 0.25 | 2.25 | 14.5 | 36 | 66.62 | 24 | 0 |
| adapt | 8 | 2 | 72 | 0.25 | 1.75 | 10.62 | 25.88 | 47.38 | 28 | 0 |
| neutral | 8 | 2 | 72 | 0.12 | 2.12 | 14.12 | 35.12 | 65.12 | 25 | 0 |
| coach | 8 | 2 | 72 | 0.12 | 1.88 | 12.38 | 30.62 | 56.75 | 26 | 0 |
| pace | 0.33333 | 3 | 24 | 3 | 12 | 66 | 162 | 300 | 13 | 200 |
| control | 0.33333 | 3 | 24 | 3 | 12 | 66 | 162 | 300 | 12 | 200 |
| range | 0.33333 | 3 | 24 | 3 | 12 | 66 | 162 | 300 | 12 | 200 |
| adapt | 0.33333 | 3 | 24 | 3 | 12 | 54 | 126 | 228 | 13 | 152 |
| neutral | 0.33333 | 3 | 24 | 3 | 12 | 66 | 159 | 294 | 13 | 196 |
| coach | 0.33333 | 3 | 24 | 3 | 9 | 57 | 138 | 255 | 13 | 170 |
| pace | 1 | 3 | 24 | 1 | 4 | 22 | 54 | 100 | 20 | 0 |
| control | 1 | 3 | 24 | 1 | 4 | 22 | 54 | 100 | 20 | 0 |
| range | 1 | 3 | 24 | 1 | 4 | 22 | 54 | 100 | 20 | 0 |
| adapt | 1 | 3 | 24 | 1 | 4 | 18 | 42 | 76 | 22 | 0 |
| neutral | 1 | 3 | 24 | 1 | 4 | 22 | 53 | 98 | 20 | 0 |
| coach | 1 | 3 | 24 | 1 | 3 | 19 | 46 | 85 | 22 | 0 |
| pace | 3 | 3 | 24 | 0.33 | 3.33 | 21.67 | 54 | 100 | 20 | 0 |
| control | 3 | 3 | 24 | 0.33 | 3.33 | 21.67 | 54 | 100 | 20 | 0 |
| range | 3 | 3 | 24 | 0.33 | 3.33 | 21.67 | 54 | 100 | 20 | 0 |
| adapt | 3 | 3 | 24 | 0.33 | 3 | 16.33 | 39.67 | 72.67 | 23 | 0 |
| neutral | 3 | 3 | 24 | 0.33 | 3.33 | 21.33 | 53 | 98 | 20 | 0 |
| coach | 3 | 3 | 24 | 0.33 | 3 | 18.67 | 46 | 85 | 22 | 0 |
| pace | 8 | 3 | 24 | 0.25 | 3.38 | 21.75 | 53.88 | 100 | 20 | 0 |
| control | 8 | 3 | 24 | 0.25 | 3.38 | 21.75 | 53.88 | 100 | 20 | 0 |
| range | 8 | 3 | 24 | 0.25 | 3.38 | 21.75 | 53.88 | 100 | 20 | 0 |
| adapt | 8 | 3 | 24 | 0.25 | 2.5 | 15.62 | 38.25 | 70.75 | 24 | 0 |
| neutral | 8 | 3 | 24 | 0.25 | 3.25 | 21.25 | 52.75 | 97.75 | 20 | 0 |
| coach | 8 | 3 | 24 | 0.25 | 2.88 | 18.5 | 45.88 | 85 | 22 | 0 |
| pace | 0.33333 | 3 | 72 | 3 | 6 | 24 | 54 | 102 | 20 | 0 |
| control | 0.33333 | 3 | 72 | 3 | 6 | 24 | 54 | 102 | 20 | 0 |
| range | 0.33333 | 3 | 72 | 3 | 6 | 24 | 54 | 102 | 20 | 0 |
| adapt | 0.33333 | 3 | 72 | 3 | 6 | 24 | 51 | 90 | 20 | 0 |
| neutral | 0.33333 | 3 | 72 | 3 | 6 | 24 | 54 | 99 | 20 | 0 |
| coach | 0.33333 | 3 | 72 | 3 | 3 | 21 | 48 | 87 | 22 | 0 |
| pace | 1 | 3 | 72 | 1 | 4 | 22 | 54 | 100 | 20 | 0 |
| control | 1 | 3 | 72 | 1 | 4 | 22 | 54 | 100 | 20 | 0 |
| range | 1 | 3 | 72 | 1 | 4 | 22 | 54 | 100 | 20 | 0 |
| adapt | 1 | 3 | 72 | 1 | 4 | 18 | 42 | 76 | 22 | 0 |
| neutral | 1 | 3 | 72 | 1 | 4 | 22 | 53 | 98 | 20 | 0 |
| coach | 1 | 3 | 72 | 1 | 3 | 19 | 46 | 85 | 22 | 0 |
| pace | 3 | 3 | 72 | 0.33 | 3.33 | 21.67 | 54 | 100 | 20 | 0 |
| control | 3 | 3 | 72 | 0.33 | 3.33 | 21.67 | 54 | 100 | 20 | 0 |
| range | 3 | 3 | 72 | 0.33 | 3.33 | 21.67 | 54 | 100 | 20 | 0 |
| adapt | 3 | 3 | 72 | 0.33 | 3 | 16.33 | 39.67 | 72.67 | 23 | 0 |
| neutral | 3 | 3 | 72 | 0.33 | 3.33 | 21.33 | 53 | 98 | 20 | 0 |
| coach | 3 | 3 | 72 | 0.33 | 3 | 18.67 | 46 | 85 | 22 | 0 |
| pace | 8 | 3 | 72 | 0.25 | 3.38 | 21.75 | 53.88 | 100 | 20 | 0 |
| control | 8 | 3 | 72 | 0.25 | 3.38 | 21.75 | 53.88 | 100 | 20 | 0 |
| range | 8 | 3 | 72 | 0.25 | 3.38 | 21.75 | 53.88 | 100 | 20 | 0 |
| adapt | 8 | 3 | 72 | 0.25 | 2.5 | 15.62 | 38.25 | 70.75 | 24 | 0 |
| neutral | 8 | 3 | 72 | 0.25 | 3.25 | 21.25 | 52.75 | 97.75 | 20 | 0 |
| coach | 8 | 3 | 72 | 0.25 | 2.88 | 18.5 | 45.88 | 85 | 22 | 0 |

### Reproducing the audit

The following instructions refer to the original research ZIP. Section 7 reports the baseline findings. The 78,840 raw visit records stay in baseline.csv in that archive.

### Lewis Games research kit

Version 1.1 adds the prestige rules on page 25. These supersede reset-count rewards. The engine is unchanged for reproducing the baseline.

Start with the PDF or Design.md. The PDF has clickable references on pages 26–27. Template.md is the reusable design review. No app or live profile was changed.

#### Reproduce from this directory

Use Node 24 and Python 3.11 or later. No third-party packages are required.

    node check.mjs
    node audit.mjs
    python3 career.py
    python3 verify.py

The commands overwrite generated CSV outputs. The game folder is the original GP economy and balance. check.mjs uses the supplied tests with adjusted import paths. Explanations of measurements and assumptions are on pages 16–20.

- baseline.csv records every visit. The award column is the available award before acting. Other state is after the visit. Visits are equally spaced including overnight, start after one interval, and contain no extra active time. first moves at one or more points. hold3 and hold5 wait for at least that many. skip never moves. paceFirst prioritises draft before launch. noLocal skips local purchases. Research defaults to launch, draft, then sponsor, buying as many as affordable in that order. A successful MAX batch counts as one command.
- career.csv is a separate workload sensitivity exercise. The career is not implemented in the app. Each row varies setup policy, checks, work and cap. Scale multiplies all fixture costs. The 36 briefs are always ordered pace, control, range. No simulated skill, purchases, transfers from baseline or player churn. Days lost to cap include the entire interval up to the last observed visit. Alter the cost list in career.py to change pacing.
- chapters.csv lists three fixture concepts per venue. The rates ignore these specific lessons. A tuning pass needs actual sector geometry, surface effects and playtests.
- track_test.csv models the example on page 14 with 12-second stops every four laps for sprint and eight for grip. On the Bedroom track sprint wins one lap but grip wins five. This test is independent of the career and the live lap model.
- events.csv is a proposed dictionary, not active tracking. Add test profile ID, elapsed timestamp, build, assignment and balance version to each event.
- sources.json contains the ordered bibliography. The public evidence concerns comparable mechanics, not GP retention.

## 10. Design studies

These earlier visual and pacing prototypes use a different stack, route order and economy. Their measured timings belong to those prototypes only. The original mock-ups are in the design PDF and prototype ZIP.

### 01 · An idle game you can just watch

Let the game do the work. Give the player a good reason to look closer, one interesting choice and a clear picture of what will happen while they are away.

**Shark Tooth Bay**

Discover fossils

**Skirting Board GP**

Grow the circuit

**Half Past Apex**

Run the team

**It Worked on Friday**

Automate a studio

**Prototype the house first**

The visual question is the biggest uncertainty. Does someone stay to watch tiny cars disappear beneath a bridge, then come back to see the garden open? Test that on two real phones before investing in more rooms. The beach is the simpler way to validate the economy.

**One rule across the four games**

Do nothing and the run can still reach prestige. A tap can change a plan, reveal a story or buy an improvement. No rhythm checks, driving, timing windows, forced check-ins or failure states. A recommended option is always active. Confirm resets manually.

**What is in this study**

Four portrait interface concepts, a 36-second animated house, a browser motion test and a small shared economy module. All quantities are starting proposals. The UI examples show different points in a run. Names and branding still need clearance.

### 02 · Shark Tooth Bay

Wake up to a cabinet with one fewer empty space. A strip of shingle gradually becomes a working fossil station as the sea washes in new finds.

**Look and movement**

Sea glass, cream labels and a warm wooden cabinet. Use two scrolling wave layers. A short belt carries pebbles under the sieve. Animate a handful of samples even at high output.

**First visit**

The tide delivers a tooth automatically. The slowest of scoop, sieve and sorter sets output. Show only that upgrade at first. The crew starts working without a swipe.

**The interesting choice**

Pin one missing species to favour its habitat, or stay on the productive strand. Auto mode targets the oldest gap. Keep the largest specimen and sell duplicates.

**Leaving the beach**

Advance every search while away. At 500 eligible searches without the pinned species, guarantee it. Reserve the best three reveals for the return screen. Never lose unviewed finds.

**Exhibit the collection**

At 20,000 gross coins, open a public exhibition. Reset local tools and money, keep the cabinet and award route charts. Run two starts at double income. A cliff cove introduces a new sieve setting. The next long-term target is assembling a complete jaw.

**First playable build**

One beach, three machines, 12 finds, two habitats and one exhibition. Sell cabinet finishes or sunset skies. Test whether a player can identify the slowest station and leave with a target pinned.

### 03 · Skirting Board GP

A single toy car loops a bedroom. By the end of the run the whole house is a race circuit, with a pack sweeping past the sofa and ducking under the flyover.

**Look and movement**

Warm timber, chunky orange track, signed corners and brightly striped toy cars. Keep the full house visible in portrait. Tap a car to follow it, then return to the whole circuit.

**First visit**

One car launches automatically. The first garage upgrade adds a second. Completed laps bolt on track sections at thresholds. Every build gets round, even a biscuit tin on tiny wheels.

**The interesting choice**

Back a sprinter for hard floors or a bouncy van for carpet. Auto-fit chooses useful wheels. A silly attachment changes the celebration animation without spoiling a run.

**While away**

Credit complete laps and keep each partial lap. Add a postcard for the biggest unlock and the best overtake. Display a replay only if it can be reconstructed from saved events.

**Move house**

Example gates are 10 laps for the study, 60 for the lounge, 200 for the kitchen and 1,000 for the garden. At 1,500 laps offer moving day. Pack away track and local upgrades. Keep cars, paint, records and blueprints. The next house starts with two cars.

**First playable build**

Four rooms, one flyover, three body shapes and a garden preview. Make the track snap together at fixed points. Leave freeform building and real collisions for a later experiment. Sell paint and trail designs.

### 04 · Half Past Apex

Run an endurance team from the pit wall. A race unfolds while you make tea. A simple race report explains how the crew made up six seconds in the rain.

**Look and movement**

A dark timing screen, lime accents and a thin circuit map with moving markers. A labelled halo identifies your car. Emphasise position changes and pit stops over constant effects.

**First visit**

A crew enters the first event for you. Drivers steer, stop and change tyres automatically. Pay a base fee for every stint, including last place. Keep the order visible without any menus.

**The interesting choice**

Choose steady or aggressive driving. Steady gives longer stints. Aggressive gains on clear laps but stops more often. A balanced preset handles changing weather and never needs rescuing.

**While away**

Resolve stints, weather and pit events in order. Save decisive moments. When the season ends, practice keeps earning base credits. No midnight pit alarm or missed rewards.

**Roll into the next season**

Three completed races qualify in any finishing position. Reset the budget, championship points and car upgrades. Keep the trophy case, driver records and a training perk. The next calendar introduces a second class of traffic.

**First playable build**

One reusable circuit, eight rivals, two tyre types and three short races. Use a results log and one rain change. Sell fictional liveries and pit wall colours. Save the 3D broadcast camera for later.

### 05 · It Worked on Friday

A gnome shop goes viral. Orders pile up behind one enormous photo. Run a web agency with pictures and plain English.

**Look and movement**

A playful desktop with offset shadows, paper-coloured panels and absurd customer tickets. Only animate the queue and completed fixes. Static screens can sleep between updates.

**First visit**

The first shop publishes itself. Visits, pictures and checkout form one pipeline. A pile of requests reveals the problem. A suggested fix improves throughput. Auto-fix can buy it for you.

**The interesting choice**

Take steady bakery orders or a festival ticket rush. Save a reusable fix for both clients. Show the difference in completed orders. No code knowledge or speed typing is required.

**While away**

Repeat a predictable traffic schedule. Cap the displayed queue and pay for completed work. No fines or lost clients. A short incident report explains the busiest minute.

**Turn a fix into a product**

At three automated clients, launch a product. Contracts, servers and cash reset. Keep the toolkit and case studies. The next studio starts with image compression. Auto mode signs clients as capacity grows.

**First playable build**

Three client cards, three processing stages, six upgrades and a dozen incidents. Sell desk themes and office mascots. The key test is whether a non-developer understands why the gnome stopped the queue.

### 06 · How the house works

Use a fixed overhead view. Draw the house once, then move small car images over it. A full race is visible with no steering, physics solver or camera controls required.

**01    Paint the house**

Export floors, furniture, shadows and track as one background. Keep the centre span as a second transparent layer.

**02    Drive both lanes**

Sample a smooth curve at regular distances. Each car has a lane, lap duration and starting position. Rotate the car along the tangent.

**03    Cross the bridge**

Draw the lower cars, then the bridge, then the upper cars. A quick car in one lane passes a slower car in the other without a collision check.

**A precisely repeatable 36-second race**

Ten cars take 12 seconds per lap. Ten take 18 seconds. In 36 seconds the group completes 30 + 20 = 50 laps. At three coins each that is 150 coins. The film begins at 802 laps with 2,406 coins. The browser test starts at zero. Both show a developed circuit.

**Growing from one room to a house**

Author a short closed loop per stage, with the same entry and exit direction at each join. At unlock, pay out the old route first. Keep each car’s fraction of a lap, swap to the longer layout and zoom out once. Reuse short straights, corners and bridges. Add a reduced-motion cut instead of zooming.

**Scaling rule**

Keep the fleet believable. Draw all 20 racers in the target view. If the garage grows to 500, rotate selected cars into the active field and pay the others as team income. Label the active field and total garage separately.

Sources  ·  [Texture batching](https://developer.android.com/games/optimize/textures)

### 07 · Battery and heat

The main cost is keeping the screen lit and drawing frames continuously. A moving car can be cheap. A full-screen effect applied to every pixel can be expensive.

| Mode | Drawing target | When to use it |
| --- | --- | --- |
| Still | Only on a change | Reduced motion or a static menu |
| Economy | 15 fps | Battery saver or a warm device |
| Standard | 30 fps | Default full-house view |
| Smooth | 60 fps | Optional after device tests |
| Hidden | No drawing | Store the time and settle on return |

**What to expect**

For 20 cars, 30 fps means about 600 car draws per second. At 60 fps that rises to 1,200. These are sprite counts, not GPU draw calls or a battery estimate. The phone may batch many cars together. Lowering the frame rate will not halve overall drain. Display brightness, refresh rate, resolution and the ad SDK all matter.

**What I would optimise first**

Cache backgrounds and shadows. Avoid full-screen blur, dynamic lights and particle trails. Cap the canvas backing resolution. On Android check thermal headroom where supported. On iOS observe thermal state. At rising load disable extras, lower the frame target and finally offer a still view. Restore quality gradually once cool.

**Compare like for like**

Test an older Android, a current Pixel and an iPhone. Use the same brightness, starting charge range, room temperature and network. Unplug, cool between runs and repeat each 30-minute test. Compare static, 15, 30 and 60 fps at 20 cars. Then vary cars at 30 fps. Repeat in the release build with ads enabled.

**Decision to make on hardware**

Log battery percentage points lost, thermal changes, slow frames and energy readings where available. Prefer 30 fps if it holds a stable 33 ms frame budget without sustained throttling. Compare the last five minutes to the first five. Never slow the economy.

Sources  ·  [Android power](https://developer.android.com/games/optimize/power)  ·  [Android profiler](https://developer.android.com/studio/profile/power-profiler)  ·  [Apple profiler](https://developer.apple.com/documentation/xcode/measuring-your-app-s-power-use-with-power-profiler)  ·  [Thermal state](https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.enum/serious)

### 08 · One clock, different rewards

Keep a pure JavaScript module outside the user interface. The renderer asks where things should be now. It cannot grant coins for drawing a frame.

| Game | Starting model or example | What the game supplies |
| --- | --- | --- |
| Beach | min(1, 2, 3) = 1 item/s | Machine capacities and finds |
| House | 10/12 + 10/18 laps/s | Fleet, route and lap times |
| Apex | 120 credits per 45s stint | Weather and pit events |
| Friday | min(18, 12, 16) = 12 orders/s | Traffic and reusable fixes |

**Settle time before changing a rate**

Take elapsed milliseconds, clamp at zero and cap absences at 24 hours. Add the previous unfinished time. Divide by the cycle period and round down for completed cycles. Save the remainder. Pay cycles × quantity × unit value × permanent multiplier. Track gross earnings separately so spending never delays prestige.

**Use the same tools with different inputs**

Next price = round(base × growth raised to the number already owned). In the beach trial, each upgrade adds three capacity. Bases are 18, 32 and 55 with growth 2.1. For a first Friday trial use 20, 35 and 45 with growth 1.65. Test against each game’s output before release. Fixed goals can use laps, races or clients instead of coins.

**Prestige example**

Divide gross earnings by 20,000, take the square root and round down. That gives the beach one chart at 20,000, two at 80,000 and three at 180,000. Give 2× income once. Later points unlock routes or automation. Pass each game’s own progress counter and goal to the award function when adapting it.

**Checked in the accompanying JavaScript tests**

Buying the slowest station immediately reaches the first beach exhibition in 20m 03s. The same target takes 10m 02s after a reset. Stop buying after two minutes and the first run takes 42m 36s in total. These are model times, not player research.

Sources  ·  [Economy maths](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-i)  ·  [Prestige maths](https://www.gamedeveloper.com/design/the-math-of-idle-games-part-iii)

### 09 · What to build first

Use Vue 3 and TypeScript for menus, a dedicated 2D canvas for motion and Capacitor for the first native test. Keep per-frame coordinates out of reactive state.

**1    Test motion before committing to an engine**

The included standalone HTML file uses one static background and a transparent drawing surface. Vary visible cars and frame target. Check if watching the pack is enjoyable for a full minute. If a target phone struggles, profile drawing, image size and compositing. Switch to a batched sprite renderer if the evidence supports it.

**2    Build one complete run**

Wire the house to a real garage, one room unlock, one optional choice, moving day and a second run. Let players leave during the tutorial. Validate the first return, a long absence and two interrupted saves. For the race film and the motion test, the route is already complete and the numbers are illustrative.

**3    Separate shared logic from game rules**

Share the clock, prices, wallet, versioned saves, settings, entitlement checks and accessibility. Keep fossils, routes, pit decisions and client incidents inside each game. The base module handles fixed rates. The house example also handles unlocks. Split periods at unlocks or weather events, settle the old rate, then continue with the new one. Aggregate repeating cycles for long absences.

**4    Free progress and safe saves**

Keep full offline production for 24 hours. Save locally in one transaction on changes and backgrounding. Offer free account linking and cloud sync, resolve divergent saves with a preview and preserve the older copy. Keep receipts separate. A confirmed reset never erases purchases or collections.

**5    Test optional spending last**

Keep the first prestige free of prompts. Test up to three opt-in cosmetic adverts per day after that. Try a £1.99 theme and a £4.99 supporter edition with equivalent instant cosmetic claims. Complete every progression path with ads disabled before release. Revisit child privacy and store obligations for the intended audience.

**What has been verified**

The fixed-rate maths passed cap and frame-independence tests. A scripted canvas check exercised the motion test. Native builds, cloud saves, battery tests, payments and ad integrations remain future work.

Sources  ·  [ICO scope](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/services-covered-by-this-code/)  ·  [AdMob rules](https://support.google.com/admob/answer/7313578)  ·  [Apple review](https://developer.apple.com/app-store/review/guidelines/)  ·  [Play Families](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)

### 10 · What happens if I do nothing?

I ran a first-house simulation starting with one car. Leaving the game alone reaches the first prestige prompt in 25 minutes 48 seconds. The player chooses when to move.

| Time | Laps required | Cars | Automatic change |
| --- | --- | --- | --- |
| Start | 0 | 1 | The bedroom loop opens |
| 0m 24s | 2 | 2 | A second car joins |
| 1m 24s | 10 | 4 | A track through the study |
| 4m 24s | 60 | 8 | A long bend past the sofa |
| 8m 36s | 200 | 14 | A kitchen loop around the table |
| 13m 48s | 500 | 20 | The full field runs together |
| 19m 48s | 1,000 | 20 | The garden opens |
| 25m 48s | 1,500 | 20 | Moving day becomes available |

**Why the first car still matters**

The starter finishes a lap every 12 seconds. New cars alternate 18 and 12 seconds and start with a full lap to go. Existing cars keep their partial progress. The test holds lap times constant across layouts. Give each new section an automatic pace adjustment to preserve those timings, or rebalance these gates if routes get slower.

**What to do between milestones**

At two cars pick a favourite and give it a name. At the study choose a funny body. At the lounge follow a particular car past the sofa. At the kitchen preview the garden. An automatic option covers every choice. Only moving day needs a decision. A player who comes back late should get to see each new room before moving.

**Verified offline**

In the supplied model one 24-hour settlement matches 86,400 one-second settlements, including unlock times, coin balance and partial laps. The MP4 shows the full field. It does not show the first-run unlock sequence.

### Lewis Games mobile experiments

Open House_Test.html in a browser with JavaScript enabled. It is self-contained. If a phone's file preview cannot execute local pages, serve this directory using a local development server. The test makes no external requests. It has no ads, account or persistent saves.

#### Two different experiments

The motion test shows an already developed course. Change 4, 12, 20 or 40 visible cars and target 15, 30 or 60 canvas updates per second. It always scores the same virtual 20 cars, starting at zero. When you select fewer or more cars the visual field is redistributed for comparison. The score continues independently. At 36 seconds the scoring fleet has completed 50 laps. The MP4 uses a different starting score. The on-screen counter measures drawing callbacks only. It cannot measure GPU presentation, battery or temperature. Reduced motion starts paused. Closing or reloading resets the experiment.

The economy test is a separate first-run simulation. Run `node test.mjs` with modern Node.js. No installation needed. The output shows a run that starts with one car, unlocks routes automatically and reaches moving day. All units are integer milliseconds and integer amounts. The 24-hour cap applies to each absence. Never call settle repeatedly from a hidden background timer.

#### Source

- economy.mjs implements prices, a fixed-cycle ledger, spending, a square-root award and a coin-based reset example. Store durable collection progress separately.
- house-run.mjs advances over automatic milestones, preserves existing car phases and leaves confirmation to the player. It stops adding new routes at moving day. Income continues. For the next run initialise the earned starting fleet and a new stage log. The generic coin-based reset is for the beach.
- test.mjs verifies active and offline results, upgrade costs through the beach trial, the first two beach runs, safe spending, clock rollback and the absence cap.
- screens contains four interface mock-ups. The 900 by 1600 images use illustrative sample numbers from separate points in the proposed games.
- art-source contains the Python artwork and film scripts. From that directory run python art.py, python race.py movie, python others.py. Set the font root in art.py to your local font collection. Requirements are Python, Pillow, NumPy, SciPy, FFmpeg and the DM Sans, Space Grotesk, Barlow Condensed, DM Mono, Nunito and Fraunces fonts. The included HTML and JavaScript tests do not require these dependencies.

These are design prototypes. Production work includes a validated save format, cloud conflict handling, purchases, device profiling, event-specific offline handling and a large-number strategy. The studio and endurance examples in the module illustrate fixed rates only.

## 11. Business case

Earlier install-based scenario and market research. All figures, external claims and policy notes in the source studies reflect the original research date. Recheck current rules, rates and eligibility before release.

### 01 · Can one game earn £250 a month?

Yes, but the original estimate assumed demand. Treat £250 as a target for a game with traction. Budget for £0 until real players demonstrate otherwise.

**3.67p**

Receipts per new player

**6,809**

Monthly installs for £250

**~1,135**

Daily players

**Monthly receipts across both stores**

Each row assumes the average number of new players per game repeats every month. A few games could account for most installs. These are scenarios with the same spending and ad assumptions, without probability weights.

| Monthly installs per game | 5 games | 10 games | 20 games |
| --- | --- | --- | --- |
| 100 | £18 | £37 | £73 |
| 1,000 | £184 | £367 | £734 |
| 4,000 | £734 | £1,469 | £2,938 |
| 10,000 | £1,836 | £3,672 | £7,344 |

**Why 20 titles do not guarantee £5,000**

The model needs about 136,200 new installs per month across the catalogue to reach £5,000. If total traffic stays at 10,000 a month, the same mix earns about £367 whether it is split across five or 20 games. More releases can spread the same attention thinner.

**Where I would invest**

Use Skirting Board GP as the discovery test and Shark Tooth Bay as the collection and retention test. Build reusable code as you go. Wait for one game to show sustained organic demand before committing to a large slate.

Receipts are after assumed purchase VAT and store fees, before marketing, hosting, support, production, refunds and company taxes. UK pricing throughout. The model counts each player once per game and excludes repeat purchases.

Sources  ·  [VAT](https://www.gov.uk/vat-rates)  ·  [Apple fees](https://developer.apple.com/app-store/small-business-program/)  ·  [Play fees](https://support.google.com/googleplay/android-developer/answer/112622?hl=en-GB)

### 02 · What 1,000 installs are worth

The shop sells a £1.99 theme and a £4.99 supporter edition. The model keeps every prestige free. Optional cosmetic videos appear only after the first prestige.

**Purchases bring in £24.72 per 1,000 installs**

Assume 1% of new players buy once, split evenly between the two products. Ten buyers spend £34.90 in total. Divide by 1.20 to remove UK VAT, then retain 85% after the assumed store fee. Confirm small-developer enrolment and terms first. Actual proceeds vary by country.

**Adverts bring in another £12**

Assume five active days over the average player’s entire lifetime, including the first day. Across all players and days, assume 20% watch 1.5 paid impressions per viewing day. That is 1,500 impressions per 1,000 installs. At £8 per 1,000 paid impressions, the publisher earns £12. These are test assumptions, including zero-view days and ad-free users.

| Scenario | Buyers | Days | Ads/day* | eCPM | Per 1k installs | For £250 |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 0.5% | 3 | 0.1 | £4 | £13.56 | 18,437 |
| Working | 1% | 5 | 0.3 | £8 | £36.72 | 6,809 |
| No ads | 1% | 5 | 0 | £0 | £24.72 | 10,113 |
| Strong | 2% | 8 | 0.6 | £10 | £97.44 | 2,566 |

*Paid impressions per active player per day, averaged over everyone. eCPM means publisher receipts per 1,000 impressions. The last column is new monthly installs per game.

**Where the assumptions could be wrong**

Unity’s 2024 report put lifetime payer conversion at 1.83% across its sample. Appodeal’s older UK chart suggests about US$9 on Android and US$12–13 on iOS per 1,000 rewarded views in Q4 2024. Neither is a current quote for cosmetic-only idle games. Replace assumptions with store and ad reports.

**Why the first month can look different**

Lifetime receipts × monthly new installs approximates steady monthly revenue once cohorts overlap. New releases can spike and fade. A single batch of 6,809 installs does not keep paying £250 every month.

Sources  ·  [Unity](https://legacy-activation-v2.unity3d.com/resources/mobile-growth-monetization-report-2024)  ·  [Appodeal](https://appodeal.com/wp-content/uploads/2025/03/Appodeal-The-Latest-eCPM-Report-2025.pdf#page=10)  ·  [VAT](https://www.gov.uk/vat-rates)  ·  [Apple fees](https://developer.apple.com/app-store/small-business-program/)  ·  [Play fees](https://support.google.com/googleplay/android-developer/answer/112622?hl=en-GB)

### 03 · Demand exists. Attention is scarce.

Ukie measured £2.07 billion of UK mobile game spending in 2025, up 7.9%. Sensor Tower forecasts that first-year games worldwide will grow downloads 35% in 2026 while their in-app revenue grows just 3%.

**UK simulation games acquired through advertising**

AppsFlyer’s Q3 2026 paid media data is an adjacent comparison. Optimised campaigns can attract high spenders. A new organic idle game with two optional products may convert quite differently.

| Platform | Paid install | Day 1 return | Day 7 return | Buyer by day 30 |
| --- | --- | --- | --- | --- |
| Android | US$2.45 | 24.73% | 6.36% | 4.55% |
| iOS | US$2.78 | 31.71% | 9.68% | 5.12% |

**The danger of buying traffic**

At 3.67p per install, £100 spent at a hypothetical £1 per install would return about £3.67 over those players’ lifetimes. Even the strong scenario returns under 10p per install. Use clips, store search, community feedback and creator coverage first. Time spent making them is still a cost.

**A wider view of retention**

GameAnalytics reports median mobile returns of 20.3% on day one, 3.8% on day seven and 0.8% on day 30. Its minimum is 10,000 monthly active users. That selection excludes many struggling releases. Three retention snapshots cannot establish the exact lifetime number of active days.

**Two indie accounts illustrate the range**

UYLLII reported about A$22 total after six months building 17 Android games, most live. Droplet Idle’s developer reported about US$13,500 gross after six months, with 8.69 million ad impressions. These are self-reports, not a representative sample.

Sources use different time periods, regions, currencies and definitions. The examples demonstrate possible outcomes only. I found no defensible median monthly net revenue for a first-time UK idle-game developer with this pricing model.

Sources  ·  [Ukie](https://ukie.org.uk/news/uk-video-games-market-reaches-8-76-billion-growing-7-4-in-2025)  ·  [Sensor Tower](https://sensortower.com/report/decode-new-mobile-game-debuts-2026)  ·  [AppsFlyer](https://www.appsflyer.com/blog/measurement-analytics/gaming-app-market-benchmarks-q3/)  ·  [GameAnalytics](https://www.gameanalytics.com/benchmarks-hub)  ·  [UYLLII](https://uyllii.com/blog/six-months-of-indie-android-games-numbers/)  ·  [Droplet Idle](https://www.reddit.com/r/IndieDev/comments/1uzxpq7/solo_dev_135k_gross_in_6_months_from_a_cozy_idle/)

### 04 · How much survives the workload?

Assume one monthly support hour per title, valued at Lewis Digital’s £65 hourly rate. This measures the cost of displaced client work. It is not necessarily money leaving the bank.

| Portfolio | Installs / game / mo | Annual receipts | After support time |
| --- | --- | --- | --- |
| 5 titles | 1,000 | £2,203 | –£1,697 |
| 5 titles | 4,000 | £8,813 | £4,913 |
| 10 titles | 1,000 | £4,406 | –£3,394 |
| 10 titles | 4,000 | £17,626 | £9,826 |
| 20 titles | 1,000 | £8,813 | –£6,787 |
| 20 titles | 4,000 | £35,252 | £19,652 |

**The £60,000 annual target**

At £250 per title per month, 20 games would bring in £60,000 in 12 months at full scale. One hour a month per title is 240 hours per year, worth £15,600. That leaves £44,400 before build time, marketing, tools, support beyond budget, hosting and taxes. Two hours instead of one reduces that to £28,800.

**A launch schedule changes the first year**

Launch one game at the start of each month on average, stopping at ten. Those ten have 75 live game-months in year one. Even if every title produces £250 immediately, that is £18,750 in year one versus £30,000 in a full year. A ramp or a decline changes both amounts.

**Concentration is a risk even when the average works**

Suppose one game brings in 16,000 installs a month and four others bring 1,000 each. That is about £734 monthly. If the leader halves its traffic, total receipts drop to £441. Additional games only reduce risk if they find their own players.

**Time to earn back the build**

Example only. A 40-hour build at £65 is £2,600 of time. At £250 a month less £65 of upkeep, the build takes just over 14 months to recover before other costs. Below roughly 1,771 monthly installs, the model cannot cover even that upkeep.

### 05 · Use AI during production

For the first two games I would ship reviewed code and finished artwork. Neither store’s published rules reviewed here show a blanket ban on that workflow. New obligations depend on what the player sees and what data moves.

**01    Store artwork and footage**

Google Play has individual asset declarations in Play Console. Assess listing images, videos and promotions separately. Apply the AI label where the applicable rules require it. On Apple, use screenshots from the actual game. Do not present the concept animation as captured live gameplay.

**02    Runtime generation**

If a player can generate liveries or dialogue, Google requires safeguards against prohibited outputs plus in-app reporting. Apple requires clear disclosure and explicit permission before sharing personal data with third-party AI. In the EU, Article 50 transparency requirements apply from 2 August 2026, including specific rules for deepfakes and AI interaction.

**03    Intellectual property**

Record tool, plan, commercial terms, reference rights, source files and human edits for art, voices, fonts, code and music. Check licence conditions and recognisable similarities. UK law addresses computer-generated works, but exclusive ownership of an individual output can be uncertain. Use original racing teams, car shapes and liveries.

**04    Family audiences and repeat releases**

Assess child access early, particularly for the toy cars. Check the UK Children’s Code and store family rules before enabling ad or analytics SDKs. Budget a no-ad version. Reuse payment and save plumbing. Every game needs a different core activity, content and player experience to reduce spam risk.

**My decision after the first release**

Measure first prestige without ads, day-seven returns, receipts per 1,000 installs and support hours. Follow organic traffic for three months. At 1,000 installs a month, improve acquisition and retention before copying the commercial model.

Sources  ·  [Play labels](https://support.google.com/googleplay/android-developer/answer/17262077?hl=en-GB)  ·  [Play AI](https://support.google.com/googleplay/android-developer/answer/13985936?hl=en-GB)  ·  [Apple review](https://developer.apple.com/app-store/review/guidelines/)  ·  [UK copyright](https://www.gov.uk/government/publications/report-and-impact-assessment-on-copyright-and-artificial-intelligence/report-on-copyright-and-artificial-intelligence)  ·  [EU AI Act](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content)  ·  [ICO scope](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/services-covered-by-this-code/)  ·  [Play Families](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)  ·  [Play spam](https://support.google.com/googleplay/android-developer/answer/9899034?hl=en-GB)

## 12. Review template

### Incremental game design review

#### Player promise

- What is satisfying before numbers start increasing?
- What can a 30-second visitor do? What can a 20-minute player practise?
- What is available after a weekend away? What changes at the end?
- What does the player get to keep even after the biggest reset?

#### Fill one row per decision

| Condition | Options | Consequence now | Consequence next visit | When the other option wins | Automation trigger |
|---|---|---|---|---|---|
| First bottleneck | | | | | |
| Third run | | | | | |
| First promotion | | | | | |
| After completion | | | | | |

#### Fill one copy per reset layer

- Eligibility metric, formula, unit, rounding, overflow behaviour and next reward
- What resets, what survives, what is spent, what happens at cap
- Compare moving now, waiting, never moving and leaving immediately after moving
- Which achieved milestone retires work or opens a decision? No unlocks from reset count alone.
- Compare ten instant resets with doing nothing. Compare ten split runs with one equal-work run. Confirm a player at a plateau can earn power without breaking a record.
- Estimate time to the same objective by staying versus resetting, including recovery. Show zero-reward restarts clearly.
- Example confirmation copy with actual values
- Offline boundary, transaction ID, conflict behaviour and migration
- What would justify removing this reset?

#### Balance review

Compare an active optimiser, one daily visit, several short visits, a 72-hour absence, no spending, a poor build and a late returning player. Simulate both early resets and deeper pushes. Report calendar time, required actions, repeated actions, spendable rewards, unused rewards and completion. Flag one strategy winning all conditions. Separate model results from human evidence.

#### Launch decision

- Primary measure and observation window
- Failure that stops release
- Evidence from someone who stopped playing
- Which assumptions changed after testing?
- Next content justified by the test

## 13. Sources

This edition incorporates the text, tables and references from the following project files. Use the originals for interactive inputs, source code, full-resolution artwork, films and raw visit logs. The archived specifications describe their own versions. Only the consolidated brief sets implementation priorities.

- [Lewis_Games_Portfolio.html](https://chatgpt.com/library?file_id=libfile_c566f482a6d88191b471b8e652ffb657&account_id=personal)
- [Lewis_Games_Revenue.html](https://chatgpt.com/library?file_id=libfile_39f2e573147c819190305c3cab65171d&account_id=personal)
- [Lewis_Games_Incremental_Design_v1.1.pdf](https://chatgpt.com/library?file_id=libfile_985f05713bdc81918ef8d1f514adcf92&account_id=personal)
- [Lewis_Games_Research_Kit_v1.1.zip](https://chatgpt.com/library?file_id=libfile_4910e750822481919fc8a5524940c4d2&account_id=personal)
- [Race_Engineer_Complete.zip](https://chatgpt.com/library?file_id=libfile_3a406d9dfaf4819190223d06d264d40e&account_id=personal)
- [Race_Engineer.mp4](https://chatgpt.com/library?file_id=libfile_d7cb3b0a04bc8191992f8fe7413ce6b4&account_id=personal)
- [Lewis_Games_Revenue.pdf](https://chatgpt.com/library?file_id=libfile_1aa01746fea481918784d0f650f3dcf6&account_id=personal)
- [Lewis_Games_Prototype.zip](https://chatgpt.com/library?file_id=libfile_eb679b6991088191994bfa963cd79e75&account_id=personal)
- [Lewis_Games_Designs.pdf](https://chatgpt.com/library?file_id=libfile_d9aa323ca8908191834c0ad6a183a5ad&account_id=personal)
- [Idle_Game_Field_Guide.pdf](https://chatgpt.com/library?file_id=libfile_9c7c1567cb1481919c9b96dfd6ae6528&account_id=personal)

### Commercial calculator references

- [Mistplay UK ad pricing](https://business.mistplay.com/resources/mobile-ads-ecpm)
- [Unity payer data](https://unity.com/resources/mobile-growth-monetization-report-2024)
- [UK VAT](https://www.gov.uk/vat-rates)
- [Apple](https://developer.apple.com/app-store/small-business-program/)
- [Google](https://support.google.com/paymentscenter/answer/112622?hl=en-GB)
