import type { Looks, Says } from '../mistakes/types'
import type { PartWords } from '../types'
import type { QuestWords, StepWords } from './types'
import { biscuitCutter } from './biscuit-cutter'
import { darkStop } from './dark-stop'
import { fairsFair } from './fairs-fair'
import { fiveMinutes } from './five-minutes'
import { ghostsFriend } from './ghosts-friend'
import { guestBook } from './guest-book'
import { hello } from './hello'
import { icySteps } from './icy-steps'
import { lastTicket } from './last-ticket'
import { lostTune } from './lost-tune'
import { missingKnight } from './missing-knight'
import { owlBox } from './owl-box'
import { postcards } from './postcards'
import { quietBell } from './quiet-bell'
import { secondTune } from './second-tune'
import { swapShelf } from './swap-shelf'
import { theBottle } from './the-bottle'
import { theGull } from './the-gull'
import { theSledge } from './the-sledge'
import { wobblyTable } from './wobbly-table'

export type { AnswerWords, QuestWords, StepWords } from './types'

/** What everybody says about each side quest, by its id in `rules/quests.json`. */
export const questWords: Record<string, QuestWords> = {
  'wobbly-table': wobblyTable,
  'missing-knight': missingKnight,
  'swap-shelf': swapShelf,
  'the-gull': theGull,
  'the-bottle': theBottle,
  'hello': hello,
  'quiet-bell': quietBell,
  'owl-box': owlBox,
  'fairs-fair': fairsFair,
  'lost-tune': lostTune,
  'dark-stop': darkStop,
  'second-tune': secondTune,
  'ghosts-friend': ghostsFriend,
  'postcards': postcards,
  'the-sledge': theSledge,
  'icy-steps': icySteps,
  'guest-book': guestBook,
  'biscuit-cutter': biscuitCutter,
  'five-minutes': fiveMinutes,
  'last-ticket': lastTicket,
}

const isMade = (step: StepWords) => step.kind === 'make'

/**
 * The words for every part a side quest has you make, in the shape a repair’s are in, so measuring, printing, carrying and
 * fitting read them without knowing. What one looks like for good depends on what you chose: `play/quests.ts` says that.
 */
export const questParts: Record<string, PartWords> = Object.fromEntries(Object.values(questWords).flatMap(({ asks, steps, answers }) =>
  steps.filter(isMade).map(({ kind: _, part, mended = Object.values(answers)[0]!.after, looksWrong: _seen, saysWrong: _said, ...words }) => [part, { ...words, asks, mended }])))

const everythingMade = Object.values(questWords).flatMap(({ steps }) => steps.filter(isMade))
/** What there is to see when one of them did not come out right, and what they say if they were looking at it. */
export const questLooks: Record<string, Looks> = Object.fromEntries(everythingMade.map(({ part, looksWrong }) => [part, looksWrong]))
export const questSays: Record<string, Says> = Object.fromEntries(everythingMade.flatMap(({ part, saysWrong }) => saysWrong ? [[part, saysWrong]] : []))
