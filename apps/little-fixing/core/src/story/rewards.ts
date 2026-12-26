import type { RewardId } from '../rules/rewards'
import type { Line } from './types'
import { printsInASpool, quickRide, stallSells } from '../rules/rewards'
import { tell } from './say'

/**
 * What a place gives you, as its page in the notebook has it. `before` is what you might have noticed while you are still
 * at it, and never says what it will be. `after` is what you have got, with the number out of the rules.
 */
export interface RewardWords {
  before: string
  after: string
}

const withIt = (id: RewardId) => ({ rewards: [id] })

export const rewardWords: Record<RewardId, RewardWords> = {
  'home-shelf': {
    before: 'Bex has been measuring the wall in your room. She says it’s nothing.',
    after: 'A shelf of your own, in your room.',
  },
  'airing-cupboard': {
    before: 'It’s still a bit damp in here. Bex says there’s a cupboard that could be good at something.',
    after: `Your filament’s in the airing cupboard. A spool does ${printsInASpool(withIt('airing-cupboard'))} prints.`,
  },
  'housewarming': {
    before: 'Bex has started counting the mugs.',
    after: 'Everybody came round. There’s been a lamp on in every window ever since.',
  },
  'pats-window': {
    before: 'Pat keeps looking at her window, and then at you.',
    after: 'Pat’s window. She sells one of each thing in it every day.',
  },
  'harbour': {
    before: 'Somebody down here knows a good place. They keep nearly telling you.',
    after: 'Mags takes you out to the sandbank. Her little boat’s on the beach, just below the harbour path.',
  },
  'maize': {
    before: 'There’s a bed dug over by the shed, with nothing in it. It’s being kept for something.',
    after: 'Fitz’s maize. He leaves a spool of PLA on your step every Monday.',
  },
  'painted-sign': {
    before: 'Somebody has left a pot of yellow paint out. It’s a very big pot.',
    after: `A sign for your stall. It sells ${stallSells(withIt('painted-sign'))} things in an evening.`,
  },
  'window-seat': {
    before: 'There’s a card on the ticket desk that says TAKEN. It isn’t on anything yet.',
    after: `A seat by the window. The railcar takes ${quickRide(withIt('window-seat'))} minutes.`,
  },
  'big-plate': {
    before: 'There’s something flat behind the belt. Nobody can get at it until it’s all going.',
    after: 'A bigger plate for every small printer.',
  },
  'night-boats': {
    before: 'There are boats out there at night. They go past a long way off.',
    after: 'A night boat puts in every Friday, and leaves you a spool in a finish.',
  },
}

/** As you wake up, and somebody has left you something that did not come in the van. */
export const broughtRound: Partial<Record<RewardId, Line[]>> = {
  'maize': [tell('Fitz has been. There’s a spool on your step, with a bit of earth on it.')],
  'night-boats': [tell('There’s a parcel on your step, done up in a very good knot. It’s still a bit damp.')],
}
