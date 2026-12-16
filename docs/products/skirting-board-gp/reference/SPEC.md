# Skirting Board GP: the supplied specification

Summary: The supplied v2.0 product, design and engineering specification (16 December 2026), kept as written.

> Kept as supplied. Where this repo and the spec differ, the repo wins: see [the first playable](../changes/2026-12-16-first-playable.md) for each difference.

## Race Engineer  /  Product, design and engineering specification

v2.0 • 16 December 2026 • Portrait iOS and Android • UK English • Original fictional toys

**The pitch.** Build a miniature race circuit around the skirting boards of a house. Watch the field sweep under a bed, take a banked turn around a table leg and disappear into the next room. Buy faster motors, improve the circuit and move house to start with a better team. No driving skill, rapid tapping, required login, advert or purchase.

**What is decided.** Race Engineer is the art direction. Skirting Board GP remains the working game title. Gameplay is an idle toy racing game. All numerical balance, names, service choices, prices and delivery milestones below are proposed defaults to test. Scope is the first commercial version unless labelled later. The supplied code implements only the deterministic economy and tests. Everything else is a build requirement.

**Authority.** This specification supersedes earlier room thresholds and orange plastic art. For numbers use src/game/balance.json plus src/game/economy.ts and tests. Update all three and the tables together. The screenshot defines the look. The animation defines the intended energy. Neither defines the geometry, counters, economy or store claims.

![Race Engineer visual target](race-engineer-concept.jpg)

Motion reference: `Race_Engineer.mp4` (30 s, silent, illustrative only) was supplied with the handoff and is kept outside the repo.

The film has a fixed view, simplified cars, repeated traffic and sample timing data. It uses background plates with discontinuous roads. Rebuild every drivable curve, chair occluder and bridge in-engine. Remove any apparent dead ends and repeated clocks. Do not extract flat buttons or ship the reference as a live background.

## 01 / Architecture decision

**Use the current monorepo and its existing React/Capacitor app scaffold.** The architecture supplied by the owner already covers release management, native integrations and lifecycle handling. Build one React app, one native project pair and one renderer. No extra native targets, Godot runtime or nested web export. The previous Godot implementation is an optional offline comparison in baseline/ outside the app. The TypeScript engine is the only runtime authority.

### Application structure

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

### Runtime ownership

- Mount one Three.js WebGL canvas behind React, controlled by an imperative renderer with init, resize, render, suspend, resume and dispose. One requestAnimationFrame owner, one camera rig and a pooled set of 20 toy meshes. Keep transforms out of React state. React renders only HUD and sheets via cached immutable snapshots at up to 5 Hz and immediate command results. Keep the game session above routes. A Strict Mode remount cannot create a second session, listeners or clock. Dispose geometry, textures, controls, listeners and frame handles on final unmount.
- Use an orthographic overview with real depth and perspective cameras for follow and gantry shots. Reuse shared geometry, instanced cars where helpful and authored linework. Cap scene backing resolution separately from CSS and UI. Clipped screen overlays stay in DOM. Apply safe-area padding once. Touch events over controls must never reach the canvas. Handle context loss by suspending rendering, retaining time and rebuilding resources from state on restore. Provide an accessible static race view with full purchasing and income when WebGL is unavailable.
- One foreground session uses performance.now() deltas, carrying fractional milliseconds, plus a persisted UTC watermark for cold starts and resume. Advance on the session clock and before commands, independent of rendering. When active is lost, settle, start a bounded save, silence audio and stop frame work. Use the app-state hook through @ld/native, plus document visibility on the web. Deduplicate all transitions through one state machine. If focus returns during a write, serialise it before the one catch-up. Do not grant both wall and monotonic time for the same interval. No periodic fetch, push or background timer is needed.
- Use only @ld/native for device features, including back, keyboard, deep links, app state, storage, secure tokens, haptics, orientation, share, review, notifications, purchases and ads. Never import a plugin in app code or dynamically bypass the architecture check. Treat cancelled and unavailable as ordinary outcomes. Missing device features degrade gracefully. Use the current return types. Extend packages/native with tests, web fallback and documentation only for a proven capability gap.
- Store small versioned snapshots in two alternating Preferences keys through @ld/native. Verify actual wrapper size, persistence and readback semantics on both platforms. If saves outgrow this design, move behind a package-owned durable storage adapter. Secure storage is for credentials. The game state and verified purchases are different records. Cloud is an explicit authenticated service, never assumed to be provided by Preferences.
- Reuse existing Apple and Google sign-in and secure credential flows for optional account linking. Keep anonymous immediate play. Use RevenueCat via @ld/native for offerings, purchase, restore and customer state. Map logical products to configured entitlement IDs by environment. Use verified server events and reconciliation for cloud entitlement changes. Do not duplicate the purchase flow with raw store plugins. AdMob remains opt-in via app metadata and audience review. Start with push, ads, Capgo and low-latency audio off. Standard web audio after interaction suffices for the spike. If later enabled, optional local reminders obey quiet hours, daily caps, permissions and player settings.
- Share simulation primitives only after a second game proves the interface. Keep the native package platform-only. Never put gameplay rules in it. Suggested later shared modules cover settlement, save versioning and test vectors. Room gates, meshes, balance and UI remain game specific.

### Native delivery and renderer decision

Configure portrait, brand sources, bundle ID, version, link domains, team and relevant permissions using app.meta.ts and brand/build.ts. Follow existing APP_ENV dev, staging and prod mapping, including .dev suffix. Use existing native:configure twice and verify the second pass has zero diff. Commit generated platform changes according to repo policy. Run existing architecture, plugin inventory, native privacy, Gradle and conditional Firebase checks. Use cap:dev:ios and cap:dev:android for iteration, changesets and release:ios / release:android for release candidates. Never edit generated platform files as the source of truth.

Do not enable OTA in the first playable. For later web-only releases verify native capability compatibility, migration and rollback first. Keep old save generations usable on downgrade. Apply updates at a settled launch boundary. Native SDKs, permissions and manifests travel through store builds. Never bypass store review.

Before commissioning all room assets, benchmark the bedroom and one extension at 1, 8 and 20 cars in release WebViews on both platforms. Compare fixed overview, camera follow and sheets. Measure idle battery, frame pacing, memory and recovery against section 09. If below target, optimise draw calls, DPR and materials, then test a baked 2D overview with directional sprites. Only revisit standalone Godot if required views still fail on intended devices and a measured native prototype improves them enough to justify replacing the existing integrations.

## 02 / Player journey

1. Cold open straight into the bedroom with a small white #04 touring car already moving. Load local first. No sign-in wall. A quiet caption says “Each lap earns 3 credits”. The start gantry flashes once. The UI shows 0/2 team laps and a real countdown to the first payout.
2. At 12 s the first car crosses the line. Add 3 and animate one small +3 for 600 ms. At 24 s a second car joins automatically, 6 credits are available and Motor I lights up. The player can ignore it. The first Motor purchase increases every car’s rate by 5 percentage points. Show 12.00 s → 11.43 s for car 04.
3. At ten team laps install the flyover and add two cars. Reveal Track. Show “Unlock hallway” with live progress towards 50. At 42/50 the player sees the composition in the reference. The original 12,480 credits, +125/s and 850 cost are mock values. Derive every number from the engine.
4. The first door opens and a short camera pullback shows both rooms. The old circuit remains visible. The first garage choice is to pin a favourite and choose paint. No dialogue blocks payouts. At 100 laps unlock the collection catalogue. At 200 enable the full timing panel. At 500 introduce Moving Day with a read-only preview.
5. At 1,500 team laps show “Ready to move” with a review button. The player can continue forever. Nothing resets until confirmation. After the first move reveal Research, free cosmetic options and the optional store in Collection.
6. A returning player sees elapsed time paid, whole laps, credits and the furthest room opened. One tap dismisses. A smaller “Tour rooms” action steps through new rooms. Money has already been applied. No watch-to-claim.

Session design target is a satisfying 20–90 second check-in and a spectator mode worth leaving open. The best first test is to watch someone who has never played an idle game. Can they tell what earned money, where the track goes next and what is permanent?

### Controls and input priority

Tap car → follow. Tap name/number on tower → same selection. Tap selected car → back to room. Pinch → zoom around midpoint between 0.75 and 2.2 times room fit, clamped to built bounds. One finger drag above 10 logical pixels → pan and cancel follow. End drag snaps to nearest built room only if its centre is within 12% of viewport span. Provide room arrows, zoom buttons and a Home camera so gestures are optional. No accelerometer or steering. Background tap in normal view dismisses tooltips only.

Sheets own touches inside their bounds. Priority is system dialog, confirmation, sheet, HUD, car, world. Each press has one owner until release. Back closes one layer, exits spectator, recentres, then delegates to OS. Touching a locked affordance shows the exact unlock condition. Treat purchases as press-and-release inside the same control. No hold-to-buy by default. Debounce while the command is committing.

### Screen contract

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

## 03 / House, circuits and cars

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

## 04 / Economy contract

Three counters. Credits buy local upgrades. Team laps open rooms. Blueprints fund permanent research. There is no fuel, hard currency, repair bill, streak loss, negative income or premium speed. Use integer arithmetic, clamp to allowed inputs and keep display rounding out of the ledger.

### Simulation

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

### Local upgrades

| ID / button | Visible at | First cost | Recursive growth | Cap | Change per level |
| --- | ---: | ---: | ---: | ---: | --- |
| motor / Tune motors | 0 laps | 6 | ×1.45 | 20 | +5 percentage points to fleet pace |
| sponsor / Sign sponsor | 2 | 12 | ×1.50 | 20 | +1 base credit per car lap |
| track / Upgrade track | 10 | 45 | ×1.65 | 12 | +40 percentage points to payout factor and visible dressing |

Round each successive price half up from the previous integer. First five Motor prices 6, 9, 13, 19, 28. Sponsor 12, 18, 27, 41, 62. Track 45, 74, 122, 201, 332. Buying levels uses the sum of actual rounded prices. Bulk 1, 10, 25 or MAX (−1 in model) buys only the affordable prefix up to cap. Show actual count, total and before/after values before committing. Hide quantities with identical outcomes. Disable if zero affordable, retain view state and show time to next affordable item. If quoted cost or level changed since preview, refresh instead of charging. Spend and increment in one save transaction.

Primary action prioritises Motor I, then Track I when unlocked and affordable. Afterwards offer affordable option with shortest payback = price / incremental projected income at settled field. Ties favour motor, track then sponsor. If none affordable show nearest ETA and a visibly disabled action. Player may pin a specific upgrade. At all caps show Focus next room or Moving Day. Never show a misleading credit cost based on the concept art.

**A design risk.** Only motor and permanent draft increase lap speed. Large sponsor and track upgrades can become redundant once motors cap. Show the true benefit and allow saving. In playtests compare time spent at all caps and track choice rates before adding another currency. At cap, show optional, permanent house decals at 5k, 25k and 100k cumulative gross milestones as free automatic rewards, with no purchase action. If the later game feels empty, add more visual objectives before lengthening gates.

### Moving Day

House number = completed moves + 1. Gate thresholds 0, 2 and 10 stay fixed. Every later gate = base × min(house number,10). Target T = 1,500 × min(house number,10). Award the largest integer n in 1…5 satisfying team laps ≥ n² × T, else zero. In the first house awards begin at 1,500 / 6,000 / 13,500 / 24,000 / 37,500. Show the next threshold and “Maximum 5” thereafter. Only total laps count. Spending cannot postpone eligibility.

1. Settle, then present “Move to House 2?” and list exactly what stays. Include current and post-move launch size and blueprint award. Cancel keeps racing.
2. On confirm acquire the profile transaction, settle again, verify expected completed move count and eligibility, include a unique command ID. If reward increased pay the higher amount. Persist previous snapshot for recovery before writing.
3. Increase bank and lifetime earned by the award. Reset coins, gross run income, team laps, elapsed run time, phases, local upgrades, room progress, temporary timing and gate state. Preserve achievements, roster unlocks, names, paint, records by layout, settings, branch preferences, lifetime earnings, blueprints, research, receipts and cloud identity.
4. Reset field to max(gate field, 1 + one if ever moved + launch level), capped at five for starting bonus only. Later gates never remove cars. The lifetime bonus is +10 percentage points per earned blueprint up to 100 and +1 flat credit once after the first move. Spending blueprints never lowers it.
5. Save atomically. Play a 1.6 s packing animation with Skip. Show the new floor plan and offer the first permanent choice. Do not replay a grant when resuming an interrupted animation.

Research prices are base + current level. All nodes visible after the first move. Launch bays costs 1/2/3, grants one more initial slot per rank. Slipstream (draft) costs 2/3/4/5, grants +10 pace points per rank. Partner network (sponsor_plus) costs 1/2/3/4/5, grants +2 base credits per lap per rank. Research changes apply immediately after settlement, persist and cannot be refunded in v1. Launch never removes an existing slot. Total spend to finish is 35. Extra bank remains visible. Avoid “new research” badges when capped.

Houses 1–3 rotate three authored floor plans, Terrace, Semi and Townhouse. Reuse modules and vary connections, furniture placements, start gantry and optional routes. After three, rotate the plans with drawing palette variants, never mirror legible text. Give a display badge after each first clear, a metallic livery at house 5 and the complete blueprint folio at 10. Beyond house 10 offer repeat runs and optional personal records at the same cap. No fabricated infinite content. After 100 earned the reward preview must explicitly show the bonus ceiling. Do not launch infinite live events in v1.

**Measured balance.** Original Godot 4.8 baseline with TypeScript parity checks in tests/check.mjs for house one. First eligible move without spending at 1,705,551 ms. Buying MAX in motor, sponsor, track order every second gives 1,031 seconds. One idle day without prestige reaches 119,128 laps and 357,384 credits. Houses 2, 5, 10 with no spend and no research reach roughly 55m33s, 2h17m19s, 4h33m56s. These are deterministic fixtures, not human retention data. A long absence can reach the five-blueprint cap. Test whether this compresses the first week too much. Do not lower offline pay to create an ad opportunity.

## 05 / Racing presentation and timing

Use low-poly 3D geometry under a fixed orthographic Three.js OrthographicCamera for the default 2.5D view. This supports true underpasses, car following and perspective spectator mode. Start at 35° down and 45° across. Frame by projecting the eight corners of the room bounds into the safe world rectangle and adding 7% padding. Place the world under CanvasLayer UI. For slow phones have a second baked blueprint background plus directional sprites using the same centreline and depth masks. Only build this fallback if profiling warrants it.

Store a route resource with layout_id, content_version, module sockets, centreline samples, lane offsets, cumulative distances, pit pose, sectors, camera volumes, occlusion groups and prop sockets. Sample each spline by baked distance, not its raw parameter. Derive forward from neighbouring samples and right from tangent cross up. Use transported up vectors on banked turns. Blend the last sample into the first. Each lane uses its own cumulative distances. Define sector ends at 32%, 66% and 100% distance. Put visible markers exactly there.

**Rendering loop.** The state store advances using monotonic elapsed milliseconds at 5 Hz and immediately before commands. Predict display phase from the last committed state plus the time since that snapshot. The predictor cannot credit money, unlock doors or write the save. At an anticipated crossing wrap the car smoothly and reconcile on commit. Reuse a pool of 20 cars and the material instances. Wheel angle = distance / radius. Add a small bank under cornering, clamped to 5°. Cars never crash, run out of fuel or stall. No rigid-body simulation.

**Spacing and overtakes.** Start cruisers outside and sprinters inside. Check signed circular distance, including wrap-around. When catching within 2.5 body lengths and the other lane is free within three lengths either way, ease across over 0.45 s on designated straight segments. Lock lane swaps for 1.5 s and through crossings. If boxed in, use a bounded visual offset of up to half a body length and ease back before the gate. Prefer momentary ghosting to changing payouts. If congestion is frequent, lengthen the visible circuit or adjust grid staging in the next balance revision. Pick render order by world depth. Fade only outlined furniture between the camera and followed car to 20% over 160 ms. Keep bridge decks solid and show a small car-number marker while under them.

**Tower.** Maintain per-slot completed laps, phase, last crossing, current lap start, best valid lap and last two sector timestamps in a timing sidecar. Competitive order uses completed laps + phase / LAP, queued cars last, slot ID breaks ties. Label it “Running order”. It favours earlier starters, never gives prizes. Leader shows actual last complete lap. Followers show time behind at the most recent timing line both crossed for the same lap, otherwise +n laps or a dash. The header is elapsed run time. Main progress is explicitly labelled Team laps. Do not repeat the leader time as session time. Update times at 5 Hz, row order at 2 Hz, avoid reflow on every frame. Tint fastest valid sector and include a triangle so colour is optional.

For each normal settlement derive individual crossings from pre-state and delta using ceil((target_work − start_phase)/rate). Preserve time spent under each rate. If route, research speed or motor changes midlap exclude that lap from personal bests. Compare records by layout, branch and pace configuration. On offline catch-up add aggregate laps to each slot using the same per-segment payout logic, reset gaps and resume valid splits at the next line. Never simulate fake overtakes or offline records. In the supplied economy add an observer inside each settlement slice before phase mutation for this sidecar. Do not duplicate revenue calculation.

**Spectator.** Manual expand button or opt-in after 30 s without input on the plain live view. Hide overlays in 250 ms. Never enter during a sheet, accessibility focus, onboarding hint or purchase. Cycle room overview 8 s, gantry 5 s, favourite chase 7 s, next room 6 s. Prefer a room containing traffic. For chase place camera 3 car lengths behind and 1.4 above, look 2 ahead, FOV 48°, damp over 250 ms. Check segment between camera and target for occluders. Revert to room view if obstructed. No roll, shake, forced screen wake or speed requirement. One tap restores controls. Reduced motion disables auto-entry, automatic cuts, camera shake, long pans, particles and zoom transitions.

## 06 / Art direction and asset plan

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

## 07 / Application boundaries and saves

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

### Snapshot v1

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

### Cloud sync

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

## 08 / Monetisation and trust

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

## 09 / Performance, quality and measurement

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

## 10 / Build sequence and definition of done

**M0 · Included.** Pure economic model, configuration and headless checks. No playable React view, artwork source meshes, production validators, platform SDK, signed app or live services. Run the Node command in section 01. No generated native folders are included.

**M1 · Vertical slice.** Mount the React app and canvas in the existing scaffold. Build orthographic bedroom with a closed two-lane loop, bed, lamp, flyover and accurate occlusion. Implement pooled toy cars, time bridge, safe-area HUD, Garage and Track sheets, one upgrade, hallway, local two-slot save, background/resume and Moving Day review. Use placeholder later-room sockets with labelled debug gates so the entire run can be tested. Add debug-only +60 s, +1 h, +24 h, reset guest, 20-car view and force thermal tier. Verify first 24 s without shortcuts. Film one actual phone. No commerce dependency.

**M2 · Complete the free loop.** Eight room modules, alternate junctions, all tiers, timing sidecar, favourites, body and paint collection, permanent research, all three floor plans, moving animation and return report. Test at least two moves on real elapsed time. Remove debug entry points in release. Require solo offline progression through the garden and a second house.

**M3 · Spectator and polish.** All cameras, zoom/room controls, audio, accessibility, tablets, backgrounds, tier fallback, replayable tour and battery matrix. Check orientation and safe area on phones and tablets. Capture real game screenshots. Get five people to play without instructions and record confusion before expanding scope.

**M4 · Cloud.** Implement validated migration, guest linking, conditional writes, conflict resolution, snapshot history, deletion and server tests. Verify airplane mode and cross-platform restore with two devices. Keep web accounts separate from native store receipts.

**M5 · Commercial.** Enable the existing RevenueCat wrapper through @ld/native only after audience review. Verify cancelled, pending, successful, restored, refunded and duplicate events. Test all progression with SDKs absent. Ads remain disabled unless approved. Remove any permanently dead buttons when a service is unavailable.

**M6 · Release.** Separate Android internal testing and TestFlight paths. CI runs headless tests, resource loading, scene smoke, licence inventory and release debug-flag scan. Android signed AAB and iOS archive use app-specific signing and monotonically increasing build numbers. Protect production publishing with manual release approval. Test update from previous build, offline boot, uninstall/restore where possible, data deletion, crash recovery and rollback. Maintain a previous compatible build and migrations. Record minimum OS, device matrix and current store SDK targets at build freeze rather than hard-coding them here.

### QA cases beyond the bundled checks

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

## 11 / Official references and handoff notes

- Internal references supplied by the owner: docs/native.md, docs/native-release.md, packages/native/src and tooling/native. Confirm against the checkout.
- [Capacitor overview](https://capacitorjs.com/docs)
- [Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/) and [Google Play billing](https://support.google.com/googleplay/android-developer/answer/10281818)
- [Google Play Families](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en-GB) and [ICO Children's Code](https://ico.org.uk/for-the-public/the-children-s-code-and-children-s-online-privacy/)

The live service choice, production signing team, exact application IDs, repository owner, target-age declaration and final store products are deliberately unresolved. They do not block M1. No native app build, hardware benchmark or user test is claimed by this handoff.
