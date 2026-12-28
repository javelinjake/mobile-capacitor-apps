import type { christmasGame } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { CORAL, CREAM, PLUM, stamp, TEAL, YELLOW } from '../../paint'

/** What was in the crackers: ten things of no use at all, about 9 by 8 each, for beside your plate. */

const INK = { K: PLUM, R: CORAL, W: '#FFFFFF', C: CREAM, Y: YELLOW, y: '#C98622', T: TEAL, t: '#6FD0BE', G: '#58B07A', g: '#A5DE8C', S: '#C9CED8', s: '#98A1B3', B: '#5D3A2A', V: '#8B6FC8', b: '#5FC4E8' }

const ROWS: Record<christmasGame.NoveltyId, readonly string[]> = {
  comb: ['.........', 'KKKKKKKKK', 'KVVVVVVVK', 'KVKVKVKVK', '.K.K.K.K.'],
  frog: ['.KK...KK.', 'KWKKKKKWK', 'KGGGGGGGK', 'KgGGGGGgK', '.KgggggK.', 'KGKKKKKGK', '.K.....K.'],
  tape: ['.KKKKK...', 'KYYYYYK..', 'KYKKKYK..', 'KYKKKYKKK', 'KYYYYYWWK', '.KKKKKKKK'],
  spanner: ['.K.K.....', 'KSKSK....', 'KSSSK....', '.KSK.....', '..KSK....', '...KSK...', '....KSSK.', '....KSKSK', '.....K.K.'],
  moustache: ['.........', '.KK...KK.', 'KBBK.KBBK', 'KBBBKBBBK', '.KBBKBBK.', '..KK.KK..'],
  die: ['KKKKKKK..', 'KWWWWWK..', 'KWRWWWK..', 'KWWRWWK..', 'KWWWRWK..', 'KWWWWWK..', 'KKKKKKK..'],
  glass: ['.KKKK....', 'KbbbbK...', 'KbWbbK...', 'KbbbbK...', '.KKKKK...', '....KyK..', '.....KyK.', '......K..'],
  ring: ['...KKK...', '..KttTK..', '...KTK...', '..KYYYK..', '.KY...YK.', '.KY...YK.', '..KYYYK..', '...KKK...'],
  whistle: ['.........', '.KKKKKKK.', 'KRRRKRRRK', 'KRRRRRKK.', 'KRKRRK...', 'KRRRRK...', '.KKKK....'],
  puzzle: ['...KK....', '..KggK...', 'KKKggKKK.', 'KGGGGGGKK', 'KGGGGGGGK', 'KGGGGGGKK', 'KKKKKKKK.'],
}

export function drawNovelty(brush: Brush, id: christmasGame.NoveltyId, x: number, y: number) {
  stamp(brush, ROWS[id], INK, x, y + 9 - ROWS[id].length)
}
