import type { Reward } from '../../rules/quests'
import type { FinishId, Who } from '../../rules/types'
import type { Line } from '../types'
import { finishCalled } from '../../rules/finishes'
import { village } from '../../rules/village'
import { tell } from '../say'

/** What you are given at the end of a side quest, in words: on its page before you start, and out loud when you have done it. */

/** Said as it is given to you. What each is called is on its spool: `finishes` in `rules/village.json`. */
const ABOUT_A_FINISH: Record<FinishId, string> = {
  silk: 'It’s as shiny as a new kettle.',
  wood: 'It looks like a shed, and it smells of one.',
  glow: 'It glows after dark, all by itself.',
  beach: 'It’s speckled, like a good egg.',
}

/** The two that nothing else in the village gives you. */
const DESIGNS: Record<string, { name: string, about: string }> = {
  'second-place-cup': { name: 'a second place cup', about: 'It’s a bit bigger than the first place one.' },
  'giant-paper-clip': { name: 'a paper clip the size of a shoe', about: 'It’s for the thicker sort of form.' },
}

export const isDesignNamed = (design: string): boolean => design in DESIGNS

const inWords = ['no', 'one', 'two', 'three', 'four', 'five', 'six']

/** "a spool of silk", "a spool of PLA", "three stamps for your post office card". */
export function giftName(gift: Reward): string {
  if ('finish' in gift)
    return `a spool of ${finishCalled(village, gift.finish).name.toLowerCase()}`
  if ('spool' in gift)
    return `a spool of ${gift.spool}`
  if ('design' in gift)
    return `the drawing for ${DESIGNS[gift.design]?.name ?? 'something new'}`
  return `${inWords[gift.stamps] ?? gift.stamps} ${gift.stamps === 1 ? 'stamp' : 'stamps'} for your post office card`
}

function aboutIt(gift: Reward): string {
  if ('finish' in gift)
    return ABOUT_A_FINISH[gift.finish]
  if ('design' in gift)
    return DESIGNS[gift.design]?.about ?? 'You can print one whenever you like.'
  return 'spool' in gift ? 'It’s only been opened to have a look.' : 'A full card gets you a free spool.'
}

/** Said once it is all done, in words that are true whether or not they could come to see it. */
export const given = (who: Who, gift: Reward): Line[] => [tell(`And from ${who}, ${giftName(gift)}. ${aboutIt(gift)}`)]
