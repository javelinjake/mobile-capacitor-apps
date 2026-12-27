import type { BenchResult, BenchStart, GearsState, Knack, PlasticId, PlateState, Save, ShapeState, SkillId, Work } from '@ld/little-fixing-core'
import type { CSSProperties, ReactNode } from 'react'
import type { PageProps } from '@/components/page-props'

/**
 * For whoever makes the next skill.
 *
 * Every small game at the bench is one page, `pages/BenchPanel.tsx`, and a skill fills in its own part of it. The page has
 * already done what is the same for all of them by the time yours is drawn: somebody has taught you the skill if you had
 * not met it, and it knows what to do when you are finished, however you got there.
 *
 * To add one:
 *
 * 1. Write its rules in `core/src/bench`, and add them to `SKILLS` there. This then stops type checking until you:
 * 2. Make a folder here with a component that takes `SkillPageProps`, and
 * 3. add a line for it to `skill-pages.ts`.
 *
 * What your component does:
 *
 * - Begins its state once, with `useState(() => yourSkill.begin(bench.start))`. `start` is the save as it was when the page
 *   opened. That matters: the right answer is lit while a skill is new, and it stops being new the moment you hand it in.
 * - Changes it only with `yourSkill.move`, so that the tests can play it with no page.
 * - Hands in `yourSkill.result(state)` with `bench.finish`, once. The page closes, and whatever comes next comes next.
 * - Draws itself with `BenchLayout`: a picture for the mat, what the page says, the longest thing it can say (that much room
 *   is kept, so the picture never changes size), the choices, and one main button. "Not now" is there already, and so is
 *   "The usual way", which takes the place of your main button once somebody knows the skill well. Set `isBegun` as soon as
 *   they do any of it themselves, and yours comes back.
 *
 * And what the owner asks of all of them: it works with a thumb, with a keyboard and with a screen reader. Nothing has to be
 * done in time, unless there is another way beside it that does not. When `bench.isCalm` is true nothing moves by itself.
 * Colour is never the only sign of anything. It fits a screen 320 points wide, whichever way up it is held.
 */
export interface SkillPageProps {
  bench: Bench
}

/**
 * The puzzle of the day is on the same mat, and is for nobody. Nothing is printed at the end of it, only the best answer
 * will do, and a page begins from what is here and not from a part.
 */
export interface TodaysPuzzle extends Record<'title' | 'done', string> {
  plate?: PlateState
  gears?: GearsState
  drawing?: ShapeState
  /** Puts one more piece where it goes. */
  showOne: (state: PlateState) => PlateState
  /** For "Not now", so that what is done so far is still there. */
  keep: (work: Work) => void
  handIn: (work: Work) => void
}

export interface Bench {
  puzzle?: TodaysPuzzle
  /** What to begin from: the part, the printer when it is about to go on one, and the save as it was when the page opened. */
  start: BenchStart
  /** What it is about to be printed in, once you have chosen. */
  plastic: PlasticId | null
  /** The save as it is now, for what there is left of anything. */
  save: Save
  /** How well you know the skill. */
  knack: Knack
  /** Nothing should move by itself. */
  isCalm: boolean
  /** Hands in how it came out, and closes the page. */
  finish: (result: BenchResult | 'lost') => void
  /** The same for a plate of pieces, which is as long in the printing as they are high. */
  finishPlate: (plate: PlateState) => void
  /** One press, and neat. Null until you know the skill that well. */
  usualWay: (() => void) | null
  /** Closes the page with nothing settled. It comes up again before the next print. */
  notNow: () => void
  /** For something that costs a little while the page stays open, like a test ring. */
  play: Pick<PageProps['play'], 'act'>
  /** Where the page goes. `BenchLayout` wants it. */
  style: CSSProperties
}

export type SkillPages<Skill extends SkillId> = Record<Skill, (props: SkillPageProps) => ReactNode>
