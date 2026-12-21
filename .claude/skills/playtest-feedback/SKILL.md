---
name: playtest-feedback
description: Turn a round of playtest or user feedback on one of this repo's apps (screenshots, notes, a meeting summary) into fixes, and fold every base-level lesson into the shared packages, the template and docs/mobile-ux.md so the next app starts with it solved. Use when the user shares feedback from playing an app on a phone, or asks to "fix the playtest feedback".
---

# Playtest feedback

Feedback from a phone is the most valuable input this repo gets. Each round fixes the app, and anything about the
base (screen position, keyboard, inputs, haptics, clocks, grids, lists, sharing) is fixed once for every app. The
goal: a new app made with `pnpm create:app` never hits a problem an older app already hit.

## 1. Read it and sort it

- Read every point, every screenshot, and the code each one touches, before planning. Find the app's newest branch
  first (`git log --oneline --all -- apps/<slug>`, `git worktree list`).
- Answer questions the user asked ("is that right?") by checking the code. Say plainly whether it is a bug and why.
- Sort each point:
  - **App**: product copy, game rules, one screen's layout. Fix in `apps/<slug>`.
  - **Base**: anything another app would hit. Fix in the shared package, wire it into `apps/template`, add the rule
    to `docs/mobile-ux.md`, and add a check to `tooling/architecture-check/architecture-check.sh` if it can be
    checked by a pattern.
  - **Decision**: wording, a trade-off or a product choice. Ask, with a recommendation.
- Check `docs/mobile-ux.md` first: a point already covered there means a rule was broken. Fix the app, and ask why
  the check did not catch it.

## 2. Plan first

Save the feedback as `docs/products/<app>/playtests/YYYY-MM-DD.md` (what was found, on which build, what changed for each) and any fix you do not make now as a `changes/` file, then run `pnpm docs:index`. Write the plan and get it approved before editing. A table per area: the feedback, what the code does today (with
file and line), and the change. Say which fixes are base-level and where each will land (package, template, doc,
check). Say what cannot be verified off a phone (haptics feel, a real keyboard).

## 3. Fix it

- Follow `AGENTS.md`. Shared code goes in `packages/*`, themed by tokens, with a unit test and a playground page.
- A new shared default must not change an existing app's behaviour by surprise: pin the old behaviour in that app
  (with a comment pointing at `docs/mobile-ux.md`) or check it still works.
- For each base-level fix, all of:
  1. the shared package (a default where safe, otherwise an option the template turns on);
  2. `apps/template`: use it, so `create:app` copies it, with an e2e test under `@base` in
     `apps/template/app/tests/e2e/app.spec.ts`;
  3. `docs/mobile-ux.md`: the rule, the reason, the shared piece; mark it **Checked** if step 4 applies;
  4. the architecture check, when a grep can find a breach. Existing breaches in other apps go in their
     `mobile-ux-allow.txt`, never in the check itself.
- Add a changeset for each app or package a player would notice.

## 4. Prove it

- `pnpm review`, and the build of every app touched (a shared change touches all of them).
- Optionally, locally, the app's full e2e and the template's (CI runs only the `@smoke` happy paths); say if they were not run.
- For an api, `pnpm db:dev` then its integration tests.
- The browser at phone size (375 wide, mobile emulation) for every visual fix: measure, do not eyeball (positions
  before and after a scroll, sizes before and after content arrives). Screenshot the result.
- Report what was not verified.

## 5. Report and offer the next step

Lead with the answers to the user's questions, then each change in a line, then which lessons went into the base
(package, template, rule, check). Commit on the app's branch, one commit per area. Do not push. End by offering to
push and build the playtest APK (`AGENTS.md`, "Test APKs").
