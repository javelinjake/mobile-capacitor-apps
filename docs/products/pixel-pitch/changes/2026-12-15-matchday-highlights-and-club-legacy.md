# Pixel Pitch — Matchday, Highlights and Club Legacy

Status: building
Size: large
Summary: Build watchable match reports, targeted recruitment and lasting club and player history while retaining the 99 cap.
Priority: 1

Starting revision `0cd6dff`. Read the [review](../research/2026-12-15-main-review/report.md) and [Gauntlet recovery ticket](../archive/2026-12-15-gauntlet-finish-scope.md). No outstanding product decisions. Tune prices against M9 simulations.
See the [follow-up review and acceptance evidence](../research/2026-12-15-matchday-review/report.md).


| Milestone | Status | Last completed commit | Next |
| --- | --- | --- | --- |
| [M0 · Fix the ball visibility and outstanding reliability issues](2026-12-15-replay-inspection.md) | Replay controls and Gauntlet recovery | 7b226da, 4370476, dbcc7c33 | Physical Save and timed-window checks |
| [M1 · Build the production replay engine](../archive/2026-12-15-match-report-engine.md) | Reports and revision protection | bd9dc56a, a6ddedf9 | Check a banked decision on another device |
| [M2 · Make full time a major part of Pixel Pitch](2026-12-14-full-time-summary.md) | Full time and in-match playback | 60fd8274, 0c837523, ce2ec1f3 | Physical playtest with reduced motion |
| [M3 · Connect live moments to the replay](2026-12-15-live-reconstruction.md) | Live trace reconstruction | d130cdfd | Review lane timing and hand contact |
| [M4 · Create an extensive replay library](2026-12-15-goal-replay-pilot.md) | 81 sequences and saved squads | f51bfea2, 668524af | Review pacing and close marking on device |
| [M5 · Match history, favourites and memorable moments](../archive/2026-12-15-report-history.md) | History, weekly choices and sharing | dc970647, ca528213, d36427b0 | Check offline reload on a second device |
| [M6 · Player careers, milestones and special shirts](../archive/2026-12-15-player-careers.md) | Careers and player highlights | 1415144d, 130151a9, 0c7d4abe | Verify long-term milestone progression |
| [M7 · Targeted recruitment and specific player purchases](../archive/2026-12-15-player-requests.md) | Requests and five saved sides | 8c4055c8, fd750f76, 3dcc1c61, 8b55d85e, 478df44e | Check themed eligibility in entry screens |
| [M8 · Repeatable club projects](../archive/2026-12-15-club-projects.md) | Projects and stadium tour | 2791c4ae, 130151a9 | Check several editions on device |
| [M9 · Economy, balance and additional recommendations](2026-12-15-matchday-balance.md) | Simulation and telemetry | dd7dfc43, e8a931bb | Assess playtest evidence before release |

## 1. Vision and agreed direction

Pixel Pitch should make three parts of managing a football club particularly satisfying.

- **Matchday.** Managers recognise their players, understand results and enjoy watching important moments.
- **Improving the squad.** Managers can deliberately pursue players, skills and combinations that suit the way they want to play.
- **Building a legacy.** Long-standing clubs and favourite players accumulate visible achievements that remain meaningful after reaching their competitive limits.

The existing football simulation, pixel-art identity, five-a-side format and 99 rating cap remain the foundations.

### Decisions already agreed with Jake

| Decision | Agreed approach |
|---|---|
| Replay presentation | Existing 2.5D pixel-art broadcast style |
| Full-time experience | Prominent still of the defining moment, with one-tap playback, highlights reel and immediate Continue |
| Replay coverage | All existing match-report competitions, delivered in stages |
| Replay variety | At least three genuinely different sequences for each of 27 play families |
| Live moments | Reconstruct meaningful player actions, including direction, contact and keeper movement |
| Match history | Recent results plus permanently pinned favourite matches |
| Club projects | Visible club history, stadium decorations and commemorations |
| Project unlock | All four stadium stands completed |
| Targeted purchases | Request a specific eligible footballer at a premium with limits |
| Player careers | Club-lifetime records that survive sales and re-signings |
| Maximum rating | Retain 99, the existing five-star system and current training limits |

### Existing work to retain

The prototype already has three playable highlights, perspective projection, procedural player animation, a stadium, ball trajectories, goalkeeper movement, audio and playback controls.

Continue from the [existing replay implementation](../../../../apps/pixel-pitch/app/src/features/game/replays) and the [prototype guide](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/main/docs/products/pixel-pitch/reference/replays/prototype.md).

The prototype remains available as a development and animation-testing environment throughout the project.

---

## 2. Phase 0 — Fix the ball visibility and outstanding reliability issues

**Priority: Immediate. Complete before expanding the replay library.**

### 2.1 Correct the ball drawing order

The existing renderer is a Canvas 2D renderer with a projected 3D coordinate system. It currently sorts the ball against whole player sprites using the projected ground position and a fixed pixel adjustment.

The ball's trajectory is already correct. The visible problem occurs when another object is painted over it.

I confirmed the issue by examining the existing Save frames and sampling the current projection calculations.

| Save replay time | Problem to check |
|---|---|
| 2.28–2.30 seconds | The receiver's lower body obscures the ball during control |
| 2.81–2.94 seconds | A nearby player's drawing order can interfere with the ball |
| 3.28–3.40 seconds | The ball can disappear behind the shooter's body immediately after contact |

The Goal replay also has several short potential overlaps during the opening dribble.

**Implementation**

- Replace the fixed ball depth adjustment with an explicit possession and contact system.
- Give every touch a known player, foot, contact time and release time.
- Separate player rendering into ground shadows, lower-body movement, torso, arms and interaction details where necessary.
- Draw a controlled ball in front of the controlling player's boots and legs whenever contact would otherwise conceal it.
- Keep the ball visible through the striking animation until it has cleared the player.
- Calculate free-flight depth from world coordinates and the camera projection.
- Preserve intentional occlusion by the goalkeeper's hands, goalposts, crossbar and net.
- Prevent unrelated players from completely hiding the ball during the decisive moment. Adjust their runs where the composition produces an avoidable overlap.
- Keep the shadow on the pitch beneath the ball.

The ball should never appear to float through another player's torso merely because it was forced to the top of every layer.

**Acceptance**

Review all three existing highlights frame by frame at normal, half and quarter speed. The ball must remain readable during possession, first touch, shooting and goalkeeper contact, with no changes to the intended trajectory or finish.

### 2.2 Improve the replay development environment

Extend the existing replay viewer with developer-only controls.

- Frame forward and backward.
- Jump to pass, receive, shot, contact and outcome.
- Toggle player paths, ball trajectory, contact points, shadows and depth values.
- Pause on every contact.
- Select a play family, variation and seed.
- Swap attacking side and kit colours.
- Preview phone, tablet and landscape composition.
- Display warnings for missing contacts, excessive clipping and an off-screen ball.

Keep these controls outside the player-facing application.

### 2.3 Close the remaining Gauntlet reliability issues

Complete the existing [Gauntlet finish scope proposal](../archive/2026-12-15-gauntlet-finish-scope.md).

- Scope pending finishes to club and match identity.
- Prevent taps and retry keys carrying between accounts.
- Preserve the original decision when retrying the same match.
- Recover a saved result across the Monday reset.
- Reconcile an unanswered kick-off before permitting another.
- Release settled retry entries when safe.
- Establish a compatibility window for older clients that omit match IDs.

These fixes should precede persistent replay history because both features depend on reliable match identity.

---

## 3. Phase 1 — Build the production replay engine

**Priority: High. Establish the shared foundation before authoring the complete animation library.**

### 3.1 Separate football outcomes from presentation

The existing match engine determines scores and creates events. The commentator then chooses the football action and wording.

Retain that model.

The replay system will reconstruct the selected football action using a deterministic, versioned description of the play.

| Layer | Responsibility |
|---|---|
| Match engine in `core` | Scores, timing, outcomes, chances and participating player slots |
| Commentary in `core` | Selects the play family, participants and accurate description |
| Replay planning in `core` | Selects a compatible variation, movement parameters and finish |
| Replay renderer in `app` | Animates the provided description |
| API | Saves authoritative match reports, revisions and career contributions |

The animation must never determine a score, change an outcome, award currency or delay settlement.

### 3.2 Introduce a versioned match report

Add the following conceptual types to Pixel Pitch core.

| Type | Purpose |
|---|---|
| `MatchReport` | Stable identity, competition, result, rewards, teams, moments and summary |
| `MatchTeamSnapshot` | Formation, starting players, names, appearance, shirt numbers, kits and relevant pre-match strengths |
| `ReplayDescriptor` | Play family, variation, seed, participants, finish detail and renderer version |
| `ReplayAction` | A pass, touch, dribble, challenge, shot, save, rebound or reaction |
| `LiveMomentTrace` | Validated information about a manager's played chance |
| `FullTimeSummary` | Verified observations, decisive moment and suggested next action |
| `CareerContribution` | Player statistics attributable to this particular report |

Each saved moment needs a stable identity independent of its minute. Multiple events can occur in the same minute.

Save compact descriptions and relevant starting data. Generate the animation frames locally.

Preserve the following information when a match is played.

- Both clubs' names, crests and kit colours.
- Starting formations and player identities.
- Player appearances, shirt numbers and positions.
- Pre-match odds and genuine tactical modifiers when available.
- Relevant team strengths, chemistry, skills and warm-up effects.
- Final score, rewards and competition consequences.
- The exact commentary selection and replay descriptor.
- Live-moment decisions and the final revision of the result.

Changing a player's current appearance, selling them or changing formation must leave historical reports intact.

### 3.3 Make commentary and animation agree

The current commentator selects from separate pools of setup and outcome sentences. Extend those selections with stable identifiers and compatible football details.

For example, a commentary line describing a curling effort going in off the post must select a compatible finish that actually hits the post.

The same rule applies to near-post shots, chips, deflections, keeper errors, saves tipped behind, rebounds and own goals.

- Select structured football details before constructing the final sentence.
- Preserve the existing score and match-event generation.
- Use a separate seeded random stream for visual selection.
- Keep current commentary available where a compatible animation has yet to be authored.
- Mark chances added purely to make a quiet written report interesting. Exclude these from career statistics, factual performance analysis and decisive highlights.

### 3.4 Save reports across competitions

Use the existing owned fixture records for league fixtures, debut matches and friendlies. Add report references and versioned snapshots without changing their existing numbering.

Introduce an owner-scoped, server-written match report collection for cross-competition history and durable presentation data.

| Competition | Required work |
|---|---|
| League | Capture reports at settlement and update them when a live or banked chance changes the result |
| Debut | Preserve the introductory experience and its free retry |
| Friendlies | Save the report using the existing negative fixture numbering |
| Level cups | Replace reliance on temporary screen memory with saved reports |
| All-Comers Cup | Save the selected line-up, opposition, match and qualification outcome |
| Gauntlet | Capture the side at kick-off and final report at settlement, including the ladder, week, rung and attempt |
| Automatically played fixtures | Generate the same compact report from the authoritative match data during catch-up |

Show shoot-out scores and ratings-based advancement distinctly from regulation-time scores. Do not invent individual penalties where they were never recorded.

Crew Clash football animation can be reconsidered separately once its duel results retain the necessary event data.

### 3.5 Handle changed results safely

A match can change after a banked Big Chance or live moment.

- Keep a stable report ID and increment its revision when the result changes.
- Preserve unaffected replay descriptors.
- Replace the appropriate conceded goal with a save when a defensive chance succeeds.
- Insert a successful attacking chance at its recorded minute.
- Record unsuccessful played chances where supported, without altering the score.
- Update decisive highlight, written commentary, summary and career records together.
- Ensure a successful second attempt supersedes the previous failed attempt for result presentation.
- Invalidate the correct cached report on every device.

Older matches without sufficient data continue to offer their written report. Do not manufacture historical player statistics or imply that generated scenes are exact recordings.

---

## 4. Phase 2 — Create an extensive replay library

**Target: 27 play families and at least 81 distinct authored sequences.**

The current commentary has 14 normal goal families, one own-goal family, five save families and seven miss families.

Each should have at least three recognisably different football sequences. Mirroring the pitch, changing the shirt colour or slightly altering the camera does not count towards those three.

### 4.1 Goals — 45 sequences

| Play family | Variation A | Variation B | Variation C |
|---|---|---|---|
| Tap-in | Byline cutback | Low cross across goal | Near-post run ahead of defender |
| Curler | Cut inside and bend far corner | Turn at edge of area | Curl in off the upright |
| Toe poke | Tight angle at near post | Loose ball in a crowd | Between defender's legs |
| Volley | First-time cross | Dropping clearance | Half-volley from a bounce |
| Solo run | Beat an advancing defender | Slalom between two players | Round the keeper |
| Rebound | Keeper parry | Return off the post | Blocked shot recovered |
| Deflection | Defender's boot | Glancing shoulder | Wrong-footed keeper from a ricochet |
| Free kick | Over the wall | Around the wall | Low shot beneath the wall |
| Penalty | Keeper sent the wrong way | High into the corner | Firm shot through the middle |
| Keeper error | Spilled catch | Fumbled ground shot | Miscontrolled back-pass |
| Long shot | Rising drive | Skidding low shot | Dipping strike from distance |
| Chip | Onrushing keeper | Tight-angle lob | Lifted over a diving goalkeeper |
| Backheel | Near-post flick | Short corner routine | Improvised finish in a scramble |
| Corner | Near-post finish | Short corner and strike | Crowded goalmouth scramble |
| Own goal | Failed clearance | Sliding interception | Deflected cross |

### 4.2 Saves — 15 sequences

| Play family | Variation A | Variation B | Variation C |
|---|---|---|---|
| Diving save | Low across goal | Mid-height full stretch | Powerful near-post drive |
| Fingertip save | Over the bar | Around the far post | Tipped onto the upright |
| Double save | Parry and rebound | Legs followed by smother | Two different attackers |
| Smother | One-on-one | Through ball intercepted | Heavy touch collected |
| Claim | High cross | Crowded corner | Lofted free kick |

### 4.3 Near misses — 21 sequences

| Play family | Variation A | Variation B | Variation C |
|---|---|---|---|
| Wide | Across goal | Dragged near post | Curl just beyond the far post |
| Over | Rising long shot | Volley over | Close-range lift |
| Post | Outside of upright | Inside post and out | Rebound across the goalmouth |
| Crossbar | Straight down and out | Up and over | Return into the area |
| Blocked | Sliding defender | Standing block | Last-ditch goal-line clearance |
| Scuffed | Weak contact | Mis-hit bouncing ball | Loss of balance when shooting |
| Rounded keeper | Angle becomes too tight | Side netting | Open-goal miss |

### 4.4 Variation within each sequence

Every authored sequence should expose compatible parameters for further variation.

| Parameter | Planned variation |
|---|---|
| Starting position | Left, centre, right, deeper attack or close-range starting point |
| Build-up | Through ball, overlap, cutback, direct run, one-two or loose-ball recovery |
| Supporting movement | Overlapping run, decoy, far-post runner, late arrival |
| Defending | Tracking, stepping up, blocking, sliding, covering or recovering |
| First touch | Immediate strike, controlled touch, turn, heavy touch or feint |
| Shooting | Placement, height, pace, curve, power and preferred foot |
| Goalkeeping | Starting position, reaction delay, push-off, reach, parry and recovery |
| Reaction | Individual celebration, team celebration, frustration, relief or disappointment |
| Camera | Follow speed, framing, slight zoom and reaction tracking |

Only combine options that make footballing sense for the selected move.

### 4.5 Avoid visible repetition

Introduce a deterministic variation selector.

- Prefer unused variations within a match.
- Avoid the previous two variations of the same family across recent matches where compatible alternatives exist.
- Avoid repeating the same opening move for successive featured highlights.
- Weight attacking movement by position and existing player characteristics without altering match outcomes.
- Choose the sequence once and save its identity and parameters.
- Keep playback identical on repeat viewing, another device and after an application restart.
- When new animation versions are added, retain support for saved versions or fall back to the written report.

A manager replaying yesterday's winner should see the same goal. A manager playing their next ten matches should encounter noticeably different football.

### 4.6 Animation quality requirements

Extend the current movement system with:

- Proper acceleration, deceleration and changes of direction.
- Planted feet and synchronised running cycles.
- Body rotation before passing and shooting.
- A visible backswing, contact and follow-through.
- Independent upper- and lower-body movement.
- Defenders responding to the play rather than running identical parallel paths.
- Keeper anticipation, weight transfer, take-off, landing and recovery.
- Natural ball deceleration, grass friction, bounce, changing spin and deflections.
- Net displacement at the actual point of contact.
- Consistent relative sizes and depth between players, ball and goal.

Represent both five-a-side line-ups. Players outside the camera's view should still have positions and sensible movement, allowing them to enter the action naturally.

Introduce reusable movement building blocks so that the library consists of data-driven football sequences instead of 81 separately programmed renderers.

### 4.7 Authoring order

| Delivery | Coverage | Total authored sequences |
|---|---|---:|
| First production slice | Tap-ins, curlers, diving saves, fingertip saves, post and wide | 18 |
| Second | Remaining three save families and five miss families | 42 |
| Third | Six additional goal families | 60 |
| Fourth | Remaining six goal families and own goals | 81 |

Each delivery must work independently. A missing variation should never prevent a player from completing a match.

---

## 5. Phase 3 — Connect live moments to the replay

The player should recognise what they actually did when a live moment appears in the highlights.

Use the existing server-validated mini-game calculations to capture meaningful action information.

| Live moment | Information to preserve | Replay behaviour |
|---|---|---|
| Penalty | Shot placement, height, keeper location and outcome | Recreate the chosen shot and corresponding dive |
| Free kick | Target corner, actual strike position, accuracy and outcome | Recreate the wall, flight and finish |
| Dribble | Successful lane changes, defenders beaten and tackle point | Reconstruct the route through the defence |
| Goalkeeper save | Shot position, timing, attempted movement and save outcome | Animate the approach, dive and contact |

The API creates the compact trace during the existing validation process. The renderer consumes that trace without resubmitting inputs or exposing server-only simulation secrets.

The trace is an illustrated reconstruction of the player's meaningful actions. Exact playback of the original mini-game interface is outside this release.

Support the following situations:

- A last-minute winner.
- An equaliser from a banked chance.
- A saved effort that changes a defeat into a draw.
- A failed attempt followed by a successful retry.
- A manager choosing to let the opportunity go.
- A chance that expires while the application is closed.

The final report must agree with rewards already granted and the official score.

---

## 6. Phase 4 — Make full time a major part of Pixel Pitch

**This is the central player-facing feature of the project.**

The full-time experience should answer four questions immediately.

1. What happened?
2. What was the moment that mattered?
3. What did my club earn or achieve?
4. What could I do next?

### 6.1 Proposed screen hierarchy

```text
┌────────────────────────────────────┐
│             FULL TIME              │
│         Floodlit League 2          │
│                                    │
│  [Crest]      3 – 2       [Crest]  │
│  Your Club                 United  │
│                                    │
│      A LAST-MINUTE WINNER!          │
├────────────────────────────────────┤
│                                    │
│       2.5D highlight preview       │
│                                    │
│                ▶                   │
│                                    │
│      38′  Reyes · Winning goal     │
├────────────────────────────────────┤
│  Watch highlights     All moments  │
├────────────────────────────────────┤
│          MATCH TIMELINE            │
│    ⚽      Save      ⚽    ⚽         │
│  ────────────────────────────────  │
│                                    │
│         THE DIFFERENCE             │
│  Your free kick made it 3–2.       │
│  Two starters played out of role.  │
│                                    │
│          Review line-up            │
├────────────────────────────────────┤
│  +3 points   +340 coins   +XP      │
│  Promotion progress                │
├────────────────────────────────────┤
│  Written report       ★ Favourite │
├────────────────────────────────────┤
│            CONTINUE                │
└────────────────────────────────────┘
```

The wireframe is illustrative. Use the existing Pixel Pitch visual language, typography, colours, pixel artwork, DaisyUI components and mobile shell.

The score, featured highlight and Continue action must be immediately accessible on a phone. Secondary details can scroll below them.

### 6.2 Contextual headlines

Generate the headline from confirmed match information.

Examples include:

- **A last-minute winner**
- **Your keeper saves the day**
- **Back from two down**
- **Promotion secured**
- **Through on penalties**
- **An upset against the favourites**
- **So close to an equaliser**
- **Three defeats on the bounce**
- **Your first clean sheet**
- **Gauntlet rung cleared**

A trophy, promotion or qualification takes priority over a generic win headline.

### 6.3 Select the featured highlight

Choose one defining moment using deterministic rules.

1. A successful player-controlled moment that changed the outcome.
2. The winning or equalising goal.
3. A decisive defensive save.
4. A significant late chance that could have changed the result.
5. A high-quality goal or save from either side.
6. A meaningful recorded miss in a goalless match.

For a defeat, a narrow miss or outstanding opposition save may be more useful than automatically showing the conceded winner.

When several events have the same priority, prefer the later event and use stable event identity to break ties.

If no suitable recorded event exists, show the result and written summary without an empty replay panel.

### 6.4 Highlight playback

The featured still opens a focused replay player.

- Play the chosen highlight immediately after the deliberate tap.
- Allow previous and next highlight selection.
- Offer **Watch all highlights** in chronological order.
- Default to a short reel of up to five selected moments.
- Make every supported recorded moment available from the timeline.
- Include pause, replay, speed, scrubbing, sound and close controls.
- Return to the same screen position when closing.
- Keep the full-time Continue action available without requiring playback.

Normal highlight length should be approximately 5–8 seconds, extending to 10 seconds where a double save or multi-stage action needs it.

### 6.5 Match timeline and statistics

Add a compact, interactive timeline showing goals, significant saves, near misses, live moments, half-time and full-time.

Display the score at each relevant event.

Use only statistics supported by saved match information.

| Include when recorded | Avoid until the simulation supports it |
|---|---|
| Goals and score progression | Possession percentages |
| Recorded chances | Invented shot totals |
| Recorded saves | Invented passing accuracy |
| Starting formations | Fabricated player ratings |
| Pre-match win, draw and loss chances | Causal momentum graphs |
| Relevant skill and chemistry effects | Fouls, cards and other unsupported events |
| Live-moment contribution | Placeholder expected-goal values |

The current engine draws the score before arranging the events. A chances timeline can accurately describe the report, but it cannot establish that pressure caused a result.

### 6.6 Explain the result

Introduce a deterministic explanation builder in `core`.

It should select one or two useful, verified observations and one relevant action.

| Situation | Example observation | Suggested action |
|---|---|---|
| Players out of position | Two starters played outside their preferred role | Review line-up |
| Better legal formation available | A different formation improves the preview against this opponent | Compare formations |
| Low chemistry | This five has limited shared chemistry | Improve chemistry |
| Missed live chance | Your free kick could have levelled the score | Practise free kicks |
| Stronger opposition | Your team entered the match as underdogs | Improve squad |
| Close Gauntlet defeat | This rung remains within reach | Change team |
| Promotion | Your club has reached a new league | View league |
| Player milestone | Reyes has scored his 50th competitive goal | View career |

Only recommend a formation or player change after validating that it is available, legal and improves the relevant preview.

Avoid assigning blame to a player when the simulation provides no evidence for it.

The recommendation should deep-link to the appropriate screen and preserve the existing line-up until the manager confirms a change.

### 6.7 Rewards and progression

Present the settled rewards together.

- League points.
- Coins and relevant bonuses.
- Pass XP.
- Promotion progress.
- Cup qualification.
- Gauntlet rung progression.
- Newly achieved career milestones.

Use a larger celebration treatment for trophies, promotion and major personal records. Ordinary results should remain quick to move through.

Avoid stacking separate blocking dialogs for every reward.

### 6.8 Competition-specific behaviour

**League and friendlies**

Use the full experience after watching, skipping or reopening a match. Preserve existing options for the next fixture and another friendly.

**Debut**

Keep the first match welcoming and concise. Introduce the highlight button and immediately preserve the route to Meet your squad.

**Cups**

Prioritise qualification and elimination. Preserve the route into a pending shoot-out and distinguish shoot-out advancement from a normal victory.

**Gauntlet**

Keep the existing automatic progression and timed windows. Show a compact result with a replay option. Deliberately opening a replay should stop subsequent auto-play and return the manager to an explicit resume action. Never extend a running match, reduce a live opportunity or delay server settlement.

**Returning after time away**

Show the most important result and a route to the remaining reports. Never require a manager to watch a sequence of missed matches before reaching their club.

---

## 7. Phase 5 — Match history, favourites and memorable moments

Create a match history section accessible through the existing football navigation.

### Initial limits

- Retain the latest **60 full match reports** across supported competitions.
- Allow **10 permanently pinned favourite matches** outside the rolling limit.
- Retain existing historical fixture records according to their current rules.
- Make the limits configurable.
- Do not sell additional favourite slots initially.

Each history entry should show both clubs, score, competition, result, key moment and favourite status.

Allow filtering by:

- All matches.
- League.
- Cups.
- Gauntlet.
- Friendlies.
- Favourites.

A favourite must preserve the complete match report and starting player appearances.

Use an owner-scoped paginated read endpoint and an authenticated, idempotent favourite action. Keep query caches scoped to the signed-in club and clear them on account change.

Keep loaded reports readable offline. The service worker continues to cache only the application shell. Use the established application data-cache conventions for private match data.

If a favourite change fails, restore the previous visible state and allow retry.

### Additional recommendation

Introduce a **Goal of the Week** feature after the replay library is stable.

Once per week, select three eligible highlights from the manager's own matches and allow them to choose a favourite. Save the chosen moment to their club history.

Start with a personal selection. Public competitions, voting and exported video sharing should be separate future proposals.

---

## 8. Phase 6 — Repeatable club projects

**Purpose: Give established clubs meaningful, visible ways to spend accumulated coins.**

The latest simulation showed that the two wealthiest profiles completed all 28 stand levels while retaining approximately one million and 2.46 million coins respectively.

Unlock **Club Projects** when every stand reaches its configured maximum. The remaining facilities can continue upgrading normally.

### 8.1 Initial project collection

The following are starting balance proposals for simulation. Store every value in configuration.

| Project | Initial cost | Construction time | Visible result |
|---|---:|---:|---|
| Supporters' banner | 25,000 | 2 hours | New banner behind the goal |
| Commemorative plaque | 50,000 | 4 hours | Permanent achievement plaque |
| Club flag collection | 75,000 | 6 hours | Additional stadium flags |
| Trophy cabinet extension | 100,000 | 12 hours | New display for a selected trophy |
| Club mural | 150,000 | 18 hours | Stadium artwork commemorating a player or season |
| Hall of Fame display | 250,000 | 24 hours | Honoured player displayed at the ground |
| Champions' monument | 400,000 | 48 hours | Permanent title celebration |
| Stadium heritage renovation | 500,000 | 72 hours | Major cosmetic stadium theme |

### 8.2 Project mechanics

- Managers select the project and eligible achievement to commemorate.
- Show the finished appearance, exact price, remaining balance and completion time before purchase.
- Use one dedicated project slot, separate from ordinary building upgrades.
- Store completion timestamps using server time.
- Complete projects while the application is closed.
- Allow previous completed designs to be equipped again without payment.
- Unlock subsequent editions through additional achievements, appearances, promotions, titles and club anniversaries.
- Use configurable price escalation for repeated editions, with a maximum multiplier.
- Keep existing trophies and achievements intact.

Projects grant no additional match strength, skill levels, energy, passive income or competitive advantages.

The stadium renderer should reflect equipped banners, decorations and club colours in replay backgrounds. Historical match favourites retain the decorations present when the match was played.

---

## 9. Phase 7 — Targeted recruitment and specific player purchases

Extend the existing transfer market with **Player Requests**.

The existing daily transfer list remains available. Player Requests provide a more expensive route for managers who have a particular objective.

### 9.1 Recruitment options

| Request | Player objective |
|---|---|
| Find a duplicate | Select an owned footballer and buy a spare copy |
| Find a skill | Find players whose existing skill matches a selected skill |
| Find a position | Fill a specific positional weakness |
| Build a Nations squad | Find eligible players from the required nation |
| Build a Clubs squad | Find players who satisfy the current club restriction |
| Complete a collection | Find an eligible missing catalogue player |

Display all matching eligible players with their name, appearance, rarity, position, rating, fixed skill, unlock requirements and exact coin price.

The manager chooses the player before spending.

### 9.2 Initial purchase rules

- Unlock after reaching Floodlit League 2.
- One targeted purchase per server day.
- Count targeted purchases towards the existing daily transfer allowance.
- Retain the shared weekly limit for Star and Legend purchases.
- Use twice the ordinary named transfer price as the starting premium.
- Respect catalogue eligibility and progression restrictions.
- Allow duplicates on a full bench when they stack onto an existing card.
- Require room before signing a new player.
- Prevent buying a useless duplicate for an already completed card unless it has an explicitly supported purpose.
- Provide no paid refresh or random recruitment outcome.

All limits and prices must live in the game configuration and be tuned through simulation.

### 9.3 Improve the upgrade experience

The existing merge system requires 2, 6, 18 and 54 spare copies for successive upgrades. Make that progression clearer.

Example:

```text
REYES                         99 OVR
★★★★☆

42 / 54 spare copies

Next upgrade
Rating                 Already at maximum
Poacher                Level 2 → Level 3
Expected goals bonus   +5% → +8%

12 more copies required

[Request another copy]
```

Use the existing `nextStarGain`, `copiesToUpgrade`, skill definitions and training limits as the source of truth.

A purchased player retains their existing assigned skill. Recruitment should never let a manager arbitrarily change a footballer's skill or bypass the normal upgrade requirements.

### 9.4 Purchase integrity

The purchase action must identify the requested player, current offer period, quoted price and eligibility context that the manager saw.

Revalidate everything within the existing club transaction. Reject an expired offer, changed price, changed squad eligibility, insufficient balance or exhausted allowance.

Use the existing signing, collection, bench, ledger, rate-limit and idempotency mechanisms.

---

## 10. Phase 8 — Player careers, milestones and special shirts

**Purpose: Give managers a reason to keep and care about favourite footballers after they finish upgrading them.**

### 10.1 Club-lifetime career records

Track records by stable club identity and catalogue player identity. A sold and subsequently re-signed footballer retains their history with that club.

Start recording competitive statistics from the feature's release.

| Statistic | Counting rule |
|---|---|
| Appearances | The player was in the recorded starting five |
| Goals | A recorded goal credited to that player |
| Saves | A confirmed save attributed to the fielded goalkeeper |
| Clean sheets | The fielded team conceded no regulation-time goals |
| Wins | A confirmed team victory with the player starting |
| Cup appearances | Participation in a competitive cup match |
| Gauntlet appearances | Participation in a settled Gauntlet attempt |
| Trophies | A confirmed title or cup victory with the player in the deciding side |
| First appearance | Earliest confirmed appearance timestamp |
| Last appearance | Most recent confirmed appearance timestamp |

Count league, cup and Gauntlet matches. Keep debut and friendly statistics separate from competitive milestone progress.

Exclude commentary-only filler events. Record assists only when the actual match data supports them.

Do not award attacking goals for own goals, and do not assign a player credit solely because the commentary substituted an unknown slot with a name.

### 10.2 Player profile

Extend the current player detail experience with three sections.

**Player**

Current ability, stars, training, position, chemistry, skills and next improvement.

**Career**

Appearances, goals, relevant goalkeeper or defensive statistics, trophies, personal records and milestone progress.

**Legacy**

Special shirt designs, unlocked honours, memorable moments and eligible club projects.

### 10.3 Milestones

Use configurable thresholds, initially:

| Achievement | Milestones |
|---|---|
| Competitive appearances | 10, 25, 50, 100, 250, 500, 1,000 |
| Goals | 10, 25, 50, 100, 250, 500 |
| Saves | 10, 25, 50, 100, 250, 500 |
| Clean sheets | 10, 25, 50, 100, 250 |
| Trophies | 1, 3, 5, 10 |
| Personal development | First skill, maximum skill, fully developed |

Make milestones visible during the appropriate full-time result, with a route to the player profile.

A milestone reached during an automatic catch-up should appear once in the return summary, even when multiple matches contributed to it.

### 10.4 Fully developed players

A footballer becomes fully developed when:

- They have reached the configured maximum number of stars.
- They have reached 99 or exhausted the training available to their rarity.
- No further existing development action can improve their playing ability.

This allows a lower-rated favourite to become a club legend even when their maximum possible rating is below 99.

### 10.5 Special shirts

Unlock a cosmetic footballer-specific shirt collection.

| Shirt | Initial requirement |
|---|---|
| Gold trim | Fully developed player |
| Century shirt | Fully developed and 100 appearances |
| Goalscorer edition | Fully developed and 50 goals |
| Goalkeeper edition | Fully developed and 50 clean sheets |
| Champions edition | Fully developed and part of a title-winning side |
| Club legend edition | Fully developed and 500 competitive appearances |

Use distinctive collars, sleeve trim, badges, numbers and subtle decorative details while retaining the club's primary kit identity.

Show the selected shirt in squad views, player profiles, highlights and suitable commemorations.

Special shirts provide no additional rating, skill power or earnings.

### 10.6 Career accounting

Apply career contributions once per settled match revision inside the same authoritative transaction as the result.

When a later chance changes the result:

- Reverse the previous contribution for affected statistics.
- Apply the corrected contribution.
- Preserve the single appearance.
- Prevent duplicate milestone notifications and repeated unlock effects.

Do not persist a separate uncontrolled client-side record of statistics.

---

## 11. Phase 9 — Economy, balance and additional recommendations

### 11.1 Keep the 99 cap

Retain:

- Maximum overall rating of 99.
- Five stars.
- Existing rarity-based training caps.
- Existing skill unlock and improvement rules.
- Current relationships between skills, formations and chemistry.

Do not introduce retirement, compulsory squad resets, ratings above 99 or a new prestige currency during these changes.

The late-game progression should come from competitive squad variety, player attachment and club history.

### 11.2 Rerun the economy simulation during implementation

Use the existing [config 13 pacing report](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/main/docs/products/pixel-pitch/reference/pacing/pacing-report-v13.md) as the baseline.

| Profile | Current year-end coins | Current median day with five 99s |
|---|---:|---:|
| Idle | 78,287 | 168 |
| Casual | 302,660 | 157 |
| Casual watching every ad | 2,460,310 | 138 |
| Engaged and skilled | 999,284 | 96 |

Add simulation profiles for:

- A manager who deliberately requests missing duplicates.
- A collector maintaining separate Nations and Clubs squads.
- A manager who declines named offers that provide no improvement.
- A manager spending spare balances on projects.
- A manager saving for the most expensive projects.

Compare the existing game, targeted recruitment alone, club projects alone and both together.

Track first promotion, time to five 99s, time to maximum stars, stand completion, facility completion, Gauntlet progress, spare coins and days without a useful purchase.

Initial acceptance targets:

- Early progression should remain broadly consistent with the existing game.
- Ordinary managers should not need to delay their first stadium upgrades to participate.
- Targeted recruitment should improve deliberate squad building without making high-rarity cards trivial to complete.
- Established clubs should have worthwhile, repeatable spending decisions.
- Cosmetic expenditure must never become necessary for competitive success.

### 11.3 Additional recommended improvements

| Recommendation | Priority | Reason |
|---|---|---|
| Saved line-ups for different competitions | High | Makes targeted recruitment and themed Gauntlet squads more useful |
| Clearly show active and inactive skills | High | Helps managers understand why a squad performs differently |
| Compare current and suggested formations | High | Gives the full-time recommendation an actionable destination |
| Club records and longest unbeaten run | Medium | Creates additional milestone opportunities |
| Personal Goal of the Week | Medium | Encourages voluntary replay viewing |
| Shareable match-result and milestone cards | Medium | Builds on existing sharing functionality |
| Real saved league opponents | Later | More valuable once results, history and replay presentation are established |
| Full-length animated matches | Deferred | Evaluate demand through highlight viewing first |
| Additional paid Pass tier | Deferred | Establish retention and remaining reward decisions first |

Keep the existing [paid rewards and age-rating follow-up](https://github.com/javelinjake/lewis-digital-react-mobile-starter/blob/main/docs/products/pixel-pitch/changes/2026-12-15-paid-routes-what-is-left.md) open until the outstanding decisions have been resolved.

---

## 12. Technical architecture, persistence and compatibility

### Core

Keep football, replay selection, match explanation, career accounting, recruitment eligibility and project progression as deterministic pure functions.

Use the existing seeded random utilities and server-supplied time. Put balance values, thresholds, availability, retention limits and tuning into versioned configuration.

Separate the modules into replay planning, match reports, summaries, career contributions, projects and targeted recruitment. Keep every source file below the repository's 500-line limit.

### App

Keep the Pixel Pitch-specific renderer and matchday experience in the app.

Use the established React, Canvas, DaisyUI and mobile shell architecture. Lazy-load replay rendering when a supported highlight is requested. Retain the standalone development viewer for authoring and inspection.

Use the existing server-state query and mutation conventions. Keep playback and navigation state transient.

### API

Add owner-scoped report history and career storage. Extend the existing club state for bounded project progress and equipped cosmetic selections.

The required public capabilities are:

| Capability | Behaviour |
|---|---|
| Read match history | Paginated, owner-scoped results and available highlights |
| Read match report | Retrieve one saved report and its current revision |
| Favourite match | Save or remove a favourite within configured limits |
| Read player career | Retrieve club-lifetime statistics and earned honours |
| Equip player shirt | Validate ownership and unlock requirements |
| Request footballer | Validate the displayed player, price, limits and squad state |
| Start club project | Validate completion requirements, selected project and cost |
| Equip completed project | Apply an owned cosmetic design |

Use authenticated actions, request idempotency, rate limits, club locking and transactional accounting for every relevant write.

### Migration strategy

1. Add optional fields and owner-scoped collections.
2. Supply defaults for existing saves through the project's established upgrade functions.
3. Deploy compatible backend changes before enabling new client actions.
4. Preserve historical fixture access.
5. Begin reliable career recording from the new feature version.
6. Keep lightweight fallbacks for older and unsupported match reports.
7. Ensure account deletion and data export cover the new owned information.

Use independent feature switches for the full-time summary, replays, expanded variation library, history, careers, targeted recruitment and projects. Each can be disabled without changing settled results or removing earned progress.

---

## 13. Testing and release criteria

No full test rerun is required for creating this plan. The checks below apply when implementing the corresponding feature.

### Replay quality

- Validate every authored sequence and both attacking directions.
- Verify ball visibility, foot contact, keeper contact and goal-frame interaction.
- Check that goals enter the net, saves remain saves and misses remain misses.
- Check that the score, player identities and commentary agree.
- Confirm deterministic playback after refresh, backwards seeking and device changes.
- Run the same variation library through multiple seeds and kit combinations.
- Review the movement at 0.25×, 0.5× and 1×.
- Test physical Android and iPhone performance before release.
- Target smooth 60 fps where supported, with a usable 30 fps fallback on lower-powered devices.

### Matchday

Cover goalless draws, narrow defeats, large wins, late equalisers, own goals, promotions, cup elimination, shoot-outs, ratings-based advancement, Gauntlet settlement and returning after time away.

Verify that reduced motion provides a static preview with deliberate playback, captions remain available, and every control can be reached without gestures.

The player must always be able to continue immediately after settlement.

### Persistence and accounting

- Replay a request after losing its response.
- Switch clubs and devices.
- Amend an older match through a banked chance.
- Confirm a player is credited once.
- Sell and re-sign a footballer.
- Remove a favourite near the history retention boundary.
- Advance the server clock across daily and weekly resets.
- Attempt stale purchases and duplicate project starts.
- Delete an account with saved reports, favourites and career records.

### Measurement

Use the existing telemetry system, excluding names and private club information.

Track voluntary highlight starts, completion, repeat viewing, manual replay selections, favourite saves, full-time recommendation usage, successful squad changes, targeted purchases, project completion and subsequent return visits.

Review after sufficient playtest activity. Prioritise voluntary repeat engagement and improvement in managers' decisions over raw time spent watching animation.

---

## 14. Delivery order and model handoff

Each milestone should be independently reviewable and committed, with its own product change document, acceptance criteria and handover notes.

| Milestone | Deliverable | Indicative effort |
|---|---|---:|
| M0 | Ball layering, replay inspection tools and Gauntlet reliability | 2–4 days |
| M1 | Shared replay descriptors, stable reports and saved team snapshots | 4–7 days |
| M2 | Full-time experience, explanation builder and first 18 replay sequences | 7–12 days |
| M3 | Live-moment reconstruction and cross-competition integration | 5–9 days |
| M4 | Remaining 63 sequences, variation selection and animation polish | 12–22 days |
| M5 | Match history, favourites and saved highlights | 3–5 days |
| M6 | Career records, milestones and special shirts | 5–8 days |
| M7 | Targeted recruitment, skill requests and saved line-ups | 4–7 days |
| M8 | Repeatable club projects and stadium personalisation | 5–9 days |
| M9 | Economy tuning, physical-device checks and release preparation | 4–7 days |

These are planning estimates for one developer working with the existing codebase. The largest uncertainty is the time needed to make 81 football sequences feel genuinely different and convincing.

**The first meaningful playable release is M0–M2.** It should be possible to assess the new matchday experience before completing the entire replay catalogue or the longer-term club features.

### Documentation handoff

The first implementation action is a documentation-only commit to `main`.

1. Save this complete plan as the agreed master change document.
2. Update the existing full-time summary, goal replay pilot and player upgrades proposals to reference the master plan and record the agreed decisions.
3. Create linked change documents for individual deliverables, keeping the existing Gauntlet reliability proposal as the tracking document for that issue.
4. Add a replay coverage checklist containing all 81 authored sequences and their implementation status.
5. Add a milestone progress table recording status, last completed commit, outstanding decisions and the next task.
6. Run `pnpm docs:index` and its index check. No application or full test rerun is necessary for this documentation-only handoff.
7. Commit and push the documentation to `main`, verifying that no unrelated work is included.

As each feature is completed, update its status, archive completed changes and add enduring implementation details to the existing reference documentation. Include player-facing changesets when production functionality becomes available.

### Instructions for another model taking over

Start from the master plan and the latest committed milestone status. Check current `main` before editing. Read the existing replay guide and December review, then continue from the first incomplete milestone.

Do not replace the working prototype, rewrite the football simulation, increase the rating cap or introduce a new graphical framework without a separately justified design decision.

Start with physical playtesting. The original Save layering correction and the live playback follow-up are committed. Before release, inspect the server switches, check the decision windows on real devices and verify replay contact against the written line.

## Replay acceptance checklist

All 81 are authored. The 486-case suite covers the ball projected on both sides at three seeds, from kick-off to impact. Strike and impact contact sheets cover all 81. These boxes remain for per-play human sign-off of contact, commentary and outcome in motion on both sides.

- [ ] Tap-in A — Byline cutback
- [ ] Tap-in B — Low cross across goal
- [ ] Tap-in C — Near-post run ahead of defender
- [ ] Curler A — Cut inside and bend far corner
- [ ] Curler B — Turn at edge of area
- [ ] Curler C — Curl in off the upright
- [ ] Toe poke A — Tight angle at near post
- [ ] Toe poke B — Loose ball in a crowd
- [ ] Toe poke C — Between defender's legs
- [ ] Volley A — First-time cross
- [ ] Volley B — Dropping clearance
- [ ] Volley C — Half-volley from a bounce
- [ ] Solo run A — Beat an advancing defender
- [ ] Solo run B — Slalom between two players
- [ ] Solo run C — Round the keeper
- [ ] Rebound A — Keeper parry
- [ ] Rebound B — Return off the post
- [ ] Rebound C — Blocked shot recovered
- [ ] Deflection A — Defender's boot
- [ ] Deflection B — Glancing shoulder
- [ ] Deflection C — Wrong-footed keeper from a ricochet
- [ ] Free kick A — Over the wall
- [ ] Free kick B — Around the wall
- [ ] Free kick C — Low shot beneath the wall
- [ ] Penalty A — Keeper sent the wrong way
- [ ] Penalty B — High into the corner
- [ ] Penalty C — Firm shot through the middle
- [ ] Keeper error A — Spilled catch
- [ ] Keeper error B — Fumbled ground shot
- [ ] Keeper error C — Miscontrolled back-pass
- [ ] Long shot A — Rising drive
- [ ] Long shot B — Skidding low shot
- [ ] Long shot C — Dipping strike from distance
- [ ] Chip A — Onrushing keeper
- [ ] Chip B — Tight-angle lob
- [ ] Chip C — Lifted over a diving goalkeeper
- [ ] Backheel A — Near-post flick
- [ ] Backheel B — Short corner routine
- [ ] Backheel C — Improvised finish in a scramble
- [ ] Corner A — Near-post finish
- [ ] Corner B — Short corner and strike
- [ ] Corner C — Crowded goalmouth scramble
- [ ] Own goal A — Failed clearance
- [ ] Own goal B — Sliding interception
- [ ] Own goal C — Deflected cross
- [ ] Diving save A — Low across goal
- [ ] Diving save B — Mid-height full stretch
- [ ] Diving save C — Powerful near-post drive
- [ ] Fingertip save A — Over the bar
- [ ] Fingertip save B — Around the far post
- [ ] Fingertip save C — Tipped onto the upright
- [ ] Double save A — Parry and rebound
- [ ] Double save B — Legs followed by smother
- [ ] Double save C — Two different attackers
- [ ] Smother A — One-on-one
- [ ] Smother B — Through ball intercepted
- [ ] Smother C — Heavy touch collected
- [ ] Claim A — High cross
- [ ] Claim B — Crowded corner
- [ ] Claim C — Lofted free kick
- [ ] Wide A — Across goal
- [ ] Wide B — Dragged near post
- [ ] Wide C — Curl just beyond the far post
- [ ] Over A — Rising long shot
- [ ] Over B — Volley over
- [ ] Over C — Close-range lift
- [ ] Post A — Outside of upright
- [ ] Post B — Inside post and out
- [ ] Post C — Rebound across the goalmouth
- [ ] Crossbar A — Straight down and out
- [ ] Crossbar B — Up and over
- [ ] Crossbar C — Return into the area
- [ ] Blocked A — Sliding defender
- [ ] Blocked B — Standing block
- [ ] Blocked C — Last-ditch goal-line clearance
- [ ] Scuffed A — Weak contact
- [ ] Scuffed B — Mis-hit bouncing ball
- [ ] Scuffed C — Loss of balance when shooting
- [ ] Rounded keeper A — Angle becomes too tight
- [ ] Rounded keeper B — Side netting
- [ ] Rounded keeper C — Open-goal miss
