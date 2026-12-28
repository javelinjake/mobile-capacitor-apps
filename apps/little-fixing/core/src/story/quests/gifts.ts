import type { Reward } from '../../rules/quests'
import type { CardNow } from '../../rules/stamps-given'
import type { FinishId, PlasticId, Who } from '../../rules/types'
import type { Line } from '../types'
import { finishCalled } from '../../rules/finishes'
import { findItem } from '../../rules/items'
import { village } from '../../rules/village'
import { inWords } from '../../words'
import { designWords } from '../designs'
import { tell } from '../say'
import { aThing } from '../stall-names'

/** What you are given at the end of a side quest, in words: on its page before you start, and out loud when you have done it. */

/** Said as it is given to you. What each is called is on its spool: `finishes` in `rules/village.json`. */
const ABOUT_A_FINISH: Record<FinishId, string> = {
  silk: 'It’s as shiny as a new kettle.',
  wood: 'It looks like a shed, and it smells of one.',
  glow: 'It glows after dark, all by itself.',
  beach: 'It’s speckled, like a good egg.',
}

/** Two people can give you a spool on one day, so what they say about it goes by what is on it. */
const ABOUT_A_SPOOL: Record<PlasticId, string> = {
  PLA: 'The end’s been tucked in, ever so neatly.',
  PETG: 'There’s a ribbon on it that used to be on something else.',
  TPU: 'It’s been dropped. It bounced.',
  ASA: 'It’s only been opened to have a look.',
  Nylon: 'It’s in a bag, in a bag, in a tin, to keep it dry.',
}

/** "a spool of silk", "a spool of PLA", "three stamps for your post office card". */
export function giftName(gift: Reward): string {
  if ('finish' in gift)
    return `a spool of ${finishCalled(village, gift.finish).name.toLowerCase()}`
  if ('spool' in gift)
    return `a spool of ${gift.spool}`
  if ('design' in gift)
    return `the drawing for ${aThing(findItem(village, gift.design))}`
  return `${inWords(gift.stamps)} ${gift.stamps === 1 ? 'stamp' : 'stamps'} for your post office card`
}

/** What Pat’s card is for, the first time. After that you know, so it is how far on it is. */
function aboutTheCard(card: CardNow | null): string {
  if (!card)
    return 'A full card gets you a free spool.'
  return card.stamps >= card.holds ? 'That fills it, so the next spool’s free.' : `That makes ${inWords(card.stamps)}. It holds ${inWords(card.holds)}.`
}

function aboutIt(gift: Reward, card: CardNow | null): string {
  if ('finish' in gift)
    return ABOUT_A_FINISH[gift.finish]
  if ('design' in gift)
    return designWords[gift.design]!.about
  return 'spool' in gift ? ABOUT_A_SPOOL[gift.spool] : aboutTheCard(card)
}

/** Said once it is all done, in words that are true whether or not they could come to see it. A drawing has a line to itself. `card` is only for stamps, once you know what they are for. */
export function given(who: Who, gift: Reward, card: CardNow | null = null): Line[] {
  const from = `And from ${who}, ${giftName(gift)}.`
  return 'design' in gift ? [tell(from), tell(aboutIt(gift, card))] : [tell(`${from} ${aboutIt(gift, card)}`)]
}
