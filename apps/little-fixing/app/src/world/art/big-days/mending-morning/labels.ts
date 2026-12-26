import type { mendingGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { INK } from '../../icons/ink'
import { box, CREAM, outlined, PLUM, stamp } from '../../paint'

/** The luggage label tied on the back of each thing, with a drawing on it of where it lives. Sunita did them, last night. */

const COATS = ['..PP...bb', '.PPPP.bbb', 'PPPPPPbbb', 'P.PP.Pbbb', '..PP..bbb', '..PP..bbb', '..PP..bbb']
const ROLLS = ['..iii....', '.iWiii...', 'iiiiiiii.', '.iiii.iWi', '...iiiiii', '.iWiiiii.', 'iiiiii...']
const BATH = ['.cc...S..', '.c.c..S..', '.c.......', 'WWWWWWWWW', '.WWWWWWW.', '.WWWWWWW.', '..W...W..']
const TRAM = ['.RRRRRRR.', 'RIIRIIRIR', 'RIIRIIRIR', 'RRRRRRRRR', 'WWWWWWWWW', '.N.N.N.N.', 'ccccccccc']
const SUN = ['H...H...H', '..HHHHH..', '.HHHHHHH.', 'HHHYYYHHH', '.HHHHHHH.', '..HHHHH..', 'H...H...H']
const STEPS = ['.......cc', '.......cc', '.....cccc', '.....cccc', '...cccccc', '.cccccccc', 'ccccccccc']
const PARCELS = ['..iiRii..', '..iiRii..', '..iiRii..', 'pppp.pppp', 'ppppppppp', '.pppp.ppp', 'ppppppppp']
const TEA = ['...S.S...', '..S.S....', '.WWWWWW..', '.WkkkkWWW', '.WWWWWW.W', '.WWWWWWWW', '..WWWW...']
const BED = ['m........', 'm........', 'mWW....m.', 'mWWBBBBm.', 'mBBBBBBm.', 'mBBBBBBm.', 'm......m.']
const SQUASH = ['...RRR...', '....R....', '.LLLLLLL.', 'LLLLLLLLL', '.LLLLLLL.', '....R....', '...RRR...']
const KETTLE = ['S.S..S...', '.S.S..S..', '.ccccc...', 'cccccccc.', '.cccccc.c', '.cccccccc', '.FOFOFO..']
const GATE = ['Z.Z.Z.Z.Z', 'ZZZZZZZZZ', 'Z.Z.Z.Z.Z', 'Z.Z.Z.Z.Z', 'Z.Z.Z.Z.Z', 'ZZZZZZZZZ', 'Z.Z.Z.Z.Z']
const HOUSE = ['....R....', '...RRR...', '..RRRRR..', '.RRRRRRR.', '..WWWWW..', '..WbbWW..', '..WbbWW..']
const MOON = ['...VVV..W', '..VV.....', '.VV......', '.VV....W.', '.VVV.....', '..VVVVV..', 'W..VVV...']
const DRAWER = ['ZZZZZZZZZ', 'ZiiiiiiiZ', 'ZiiiYiiiZ', 'ZZZZZZZZZ', 'ZiiiiiiiZ', 'ZiiiYiiiZ', 'ZZZZZZZZZ']
const PEPPER = ['.n.n..n..', 'n..n.n..n', '..kkkkk..', '.kkkkkkk.', '.WWWWWWW.', '.iiiiiii.', 'CCCCCCCCC']
const JAM = ['..CCCCC..', '..RRRRR..', '.RRPRRRR.', '.RWWWWWR.', '.RWrWrWR.', '.RWWWWWR.', '.RRRRRRR.']

const LIVES: Record<mendingGame.ThingId, readonly string[]> = {
  'coat-hook': COATS,
  'mixer-gear': ROLLS,
  'soap-dish': BATH,
  'points-roller': TRAM,
  'cab-visor': SUN,
  'basket-clip': SUN,
  'satchel-loop': STEPS,
  'trolley-wheel': PARCELS,
  'dinosaur': TEA,
  'castle': BED,
  'frog': SQUASH,
  'tongs': KETTLE,
  'gate-pin': GATE,
  'clock-foot': HOUSE,
  'fridge-pull': MOON,
  'chess-queen': DRAWER,
  'gnome-hat': SUN,
  'blind-acorn': MOON,
  'pepper-mill': PEPPER,
  'pan-handle': JAM,
}

export const LABEL = { wide: 21, tall: 13 }

/** 21 by 13, with its top left at `x`, `y`, and its string going off to the left. */
export function label(brush: Brush, id: mendingGame.ThingId, x: number, y: number) {
  box(brush, PLUM, x - 6, y + 2, 5, 1)
  box(brush, PLUM, x - 3, y + 4, 6, 1)
  box(brush, PLUM, x - 4, y + 3, 2, 1)
  outlined(brush, CREAM, x, y, LABEL.wide, LABEL.tall)
  // The corners cut off, and the hole the string goes through.
  box(brush, '#E8D3A2', x + 1, y + LABEL.tall - 2, LABEL.wide - 2, 1)
  box(brush, PLUM, x + 3, y + 5, 2, 2)
  stamp(brush, LIVES[id], INK, x + 8, y + 3)
}
