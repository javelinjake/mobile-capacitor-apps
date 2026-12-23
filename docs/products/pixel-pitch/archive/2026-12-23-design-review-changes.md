# The design review's five steps

Status: built
Size: large
Summary: A new home screen (Collect, the match, one To do list), the result first at full time, calmer screens, and the bugs found by the 23 December design review.

From the [design and UX review](../research/2026-12-23-design-ux-review/report.md) of 23 December 2026, which has the reasons, the measurements and the pictures. Jake asked for all of it on the same day. App and shared packages only: no rule, number or api changed.

![The home screen before and after, with the same club back after a night away](../research/2026-12-23-design-ux-review/images/home-built.png)

*The same club, back after a night away. Before on the left, now on the right.*

## A decision that changed

The [return session](2026-12-11-return-session.md) work of December left the stadium's coins, the login streak and goals out of the "Ready now" list, so that **each reward was collected where it is earned**. The review found that this is why the coins were hard to find: a returning player scrolled 2.5 screens to them while the list at the top could say "All caught up". Now:

- Collect is always the first card on Club, and is also on the Stadium page, where the coins are earned.
- The streak, the free pack and a finished quest are claimed from the To do list. The rest of the list goes to the screen that has the reward.

[Staging the club screen](2026-12-14-stage-the-club-screen.md) still holds: `hub-stage.ts` decides what a new club sees on its first day.

## What was built

**Bugs (step 1).** The button styles were written in a CSS layer that daisyUI's rules beat, so the pixel edges, navy buttons and readable disabled text never showed. They now sit in a layer inside `utilities`, declared after daisyUI's. Also line heights, "Match 21 to watch" opening match 21, a formation switch offered only when it changes the odds, and Skip putting away one hint.

**The home screen (steps 2 and 3).**

- Order for a returning player: Collect (with what happened while away), the next match, To do, then the quest as one row, one question at a time (`Prompts`), the tiles and what is coming. A new club on the guided steps sees the step first, with the card it is about straight under it.
- `lib/todo.ts` builds the one list, sorted by what runs out first. Four rows show, then **Show all**. A claimed row stays for a moment with what it paid, so nothing jumps under a thumb. It replaces `ReadyNow`, `PlayNow` and `ready-list.ts`.
- One filled yellow button: Collect, or **Kick off now** while that is free, when Collect turns cyan.
- `lib/tab-dots.ts`: a red dot in place of a count, only where there is something to take or a go that is lost if it is not played today. Arcade energy and merges have none.
- The NEXT bar belongs to the first session (`lib/hints.ts`). It never scrolls the page: a target out of view gets the finger at the edge of the screen, pointing the way.
- The balance counts up when it grows (`useCountUp`).
- Back and the tab bar open a screen where it was left (`MobileShell keepPlace`), in the template too.

**Full time (step 4).** The result and what it paid, then the story of the match, then the button. A free next match is the yellow one; when the next match costs gems, Continue is.

**The other screens (step 5).**

- Squad: the odds and one suggestion above the pitch. The comparison table, skills, chemistry and the key to the pitch are behind **Why this score**.
- League Pass opens on the first tier with something to claim and the next few; the rest is behind **All 30 tiers**. Transfer list starts with players who would start for the club. Album starts with the teams the player has begun, the rest folded by nation.
- Arcade, Packs, Cups: one yellow button on a screen, and rules read once behind the (i).
- Nothing under 15px except inside card art, and 44px for every button measured at 360 and 320 wide.

## Still to find out

A playtest, on a phone: the time from opening the app to collecting, and whether a player can say what to do next after five seconds on the home screen. Nothing here has been tried by players, or on a real iPhone or Android phone.
