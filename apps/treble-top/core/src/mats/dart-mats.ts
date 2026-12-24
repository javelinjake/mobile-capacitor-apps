import type { MatDetails } from './types'
import { MAT } from '../numbers'

/** Blue: they change the darts and how they fly. */
export const DART_MATS = {
  spare: {
    name: 'Spare dart',
    text: 'One more dart every match',
    kind: 'dart',
    free: true,
    darts: MAT.spareDart.darts,
  },
  heavy: {
    name: 'Heavy tips',
    text: 'Darts wander half as much',
    kind: 'dart',
    free: true,
    wander: MAT.heavyTips.wander,
  },
  magnet: {
    name: 'Magnet tips',
    text: 'Darts drift towards the last one',
    kind: 'dart',
    free: false,
    pull: MAT.magnetTips.pull,
  },
  straight: {
    name: 'Straight flights',
    text: 'Half the drift from side to side',
    kind: 'dart',
    free: true,
    side: MAT.straightFlights.side,
  },
  slow: {
    name: 'Slow hand',
    text: 'A third less error up and down',
    kind: 'dart',
    free: false,
    up: MAT.slowHand.up,
  },
  golden: {
    name: 'Golden dart',
    text: 'Your first dart each match scores triple',
    kind: 'dart',
    free: true,
    times: (_, { match }) => match.hits.length === 0 ? MAT.goldenDart.times : 1,
  },
  last: {
    name: 'Last orders',
    text: 'Your last dart each match scores triple',
    kind: 'dart',
    free: true,
    times: (_, { match }) => match.dartsLeft === 1 ? MAT.lastOrders.times : 1,
  },
  twin: {
    name: 'Twin tips',
    text: 'Every fourth dart scores twice',
    kind: 'dart',
    free: false,
    times: (_, { match }) => (match.hits.length + 1) % MAT.twinTips.every === 0 ? MAT.twinTips.times : 1,
  },
  boomerang: {
    name: 'Boomerang',
    text: 'Darts that miss the board come back, twice a match',
    kind: 'dart',
    free: false,
    missesThatComeBack: MAT.boomerang.misses,
  },
  free: {
    name: 'Free sample',
    text: 'The first dart of each match doesn’t count as used',
    kind: 'dart',
    free: false,
    freeDarts: MAT.freeSample.darts,
  },
} satisfies Record<string, MatDetails>
