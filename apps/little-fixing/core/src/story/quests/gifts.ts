import type { FinishId, Who } from '../../rules/types'
import type { Reward } from '../../rules/quests'
import type { Line } from '../types'
import { tell } from '../say'

/** What you are given at the end of a side quest, in words: on its page before you start, and out loud when you have done it. */

const FINISHES: Record<FinishId, { name: string, about: string }> = {
  silk: { name: 'Silk', about: 'It’s as shiny as a new kettle.' },
  wood: { name: 'Wood', about: 'It looks like a shed, and it smells of one.' },
  glow: { name: 'Glow', about: 'It glows after dark, all by itself.' },
  beach: { name: 'Beach', about: 'It’s speckled, like a good egg.' },
}

/** The two that nothing else in the village gives you. */
const DESIGNS: Record<string, { name: string, about: string }> = {
  'second-place-cup': { name: 'a second place cup', about: 'It’s a bit bigger than the first place one.' },
  'giant-paper-clip': { name: 'a paper clip the size of a shoe', about: 'It’s for the thicker sort of form.' },
}

export const isDesignNamed = (design: string): boolean => design in DESIGNS

const inWords = ['no', 'one', 'two', 'three', 'four', 'five', 'six']

/** "a spool of Silk", "three stamps for your post office card". */
export function giftName(gift: Reward): string {
  if ('finish' in gift)
    return `a spool of ${FINISHES[gift.finish].name}`
  if ('spool' in gift)
    return `a spool of ${gift.spool}`
  if ('design' in gift)
    return `the drawing for ${DESIGNS[gift.design]?.name ?? 'something new'}`
  return `${inWords[gift.stamps] ?? gift.stamps} ${gift.stamps === 1 ? 'stamp' : 'stamps'} for your post office card`
}

const aboutIt = (gift: Reward): string => {
  if ('finish' in gift)
    return FINISHES[gift.finish].about
  if ('design' in gift)
    return DESIGNS[gift.design]?.about ?? 'You can print one whenever you like.'
  return 'spool' in gift ? 'It’s only been opened to have a look.' : 'Five of those is a free spool.'
}

/** Said once it is all done. */
export const given = (who: Who, gift: Reward): Line[] => [tell(`${who} gives you ${giftName(gift)}, as well. ${aboutIt(gift)}`)]
