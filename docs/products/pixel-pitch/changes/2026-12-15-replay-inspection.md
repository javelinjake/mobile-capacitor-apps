# M0 · Fix the ball visibility and outstanding reliability issues

Status: building
Size: large
Summary: Fix the ball visibility and outstanding reliability issues.

[Master plan](2026-12-15-matchday-highlights-and-club-legacy.md) · Follow the milestone order and acceptance checks in sections 13 and 14.

## Progress on main

The original three scenes use camera scale for depth and explicit boot-contact windows. The Save covering run leaves the shooting lane. The inspector steps in 20 ms increments, seeks to each beat, pauses at touches and overlays paths, contacts and depth. It also switches shadows, mirrors the attack, changes either kit, derives flank and kits from a seed, lists the 27 families with what is drawn, and previews the phone, tablet and landscape film with the ball's size there ([guide](../reference/replays/prototype.md#inspect-a-replay)). The offline builder includes these tools. The Gauntlet client now scopes pending sends to club and match, checks the active cached club and releases settled entries. Across Monday's reset the view carries each ladder's `lastWeekRun`: the app reads a finish's saved result from the match's own week, watches or settles last week's match after reopening, and labels it last week's with a route to this week's ladder. A kick-off keeps one Idempotency-Key and the team first sent for the next match id until the server answers (`gauntlet-kickoff.ts`); after a lost answer the ladder reads the run again, adopts the match that kick-off started, and kicking off again replays the first answer. A finish without `matchId` and `week` is refused with 426 `gauntlet-update-app` ([why the window closed before release](../archive/2026-12-15-gauntlet-finish-scope.md#built)).

Sections 2.1 to 2.3 are on main. Next check the offline playtest APK on a phone (ball readability at full, half and quarter speed, Gauntlet backgrounding, screen lock and reopening), then archive M0 and start M1. Keep the remaining milestones open.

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
