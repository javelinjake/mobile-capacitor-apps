import type { Brush } from '../paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, stamp, TEAL, YELLOW } from '../paint'
import { wordsWide, writeMiddle } from './letters'
import { oval } from './shapes'
import { snowAlong } from './snow'

/** What hangs on the front of a building: awnings, signs, and the chimney with its smoke. */

/** Striped cloth over a window, stripes 8 wide, with a scalloped edge. `deep` tall, the scallops included. Make the width a multiple of 8 and two more. */
export function awning(brush: Brush, x: number, y: number, width: number, colour = CORAL, deep = 14, other = '#FFF3DC') {
  box(brush, 'rgba(32, 18, 58, 0.24)', x + 2, y + deep, width - 2, 4)
  box(brush, PLUM, x, y, width, deep - 3)
  for (let stripe = 0; stripe * 8 < width - 2; stripe++) {
    const left = x + 1 + stripe * 8
    const wide = Math.min(8, x + width - 1 - left)
    const isCream = stripe % 2 === 1
    box(brush, PLUM, left, y + deep - 3, wide, 2)
    box(brush, PLUM, left + 1, y + deep - 1, wide - 2, 1)
    box(brush, isCream ? other : colour, left, y + 1, wide, deep - 4)
    box(brush, isCream ? other : colour, left + 1, y + deep - 3, wide - 2, 2)
    box(brush, 'rgba(32, 18, 58, 0.18)', left, y + deep - 6, wide, 3)
    box(brush, 'rgba(32, 18, 58, 0.18)', left + 1, y + deep - 3, wide - 2, 2)
  }
  box(brush, 'rgba(255, 255, 255, 0.3)', x + 1, y + 1, width - 2, 1)
  snowAlong(brush, x + 1, y + 1, width - 2, 4)
}

/** An awning on its own, for the `over` layer: people walk under it. */
export const paintAwning = (width: number, colour?: string, deep = 14) => picture(width, deep + 4, brush => awning(brush, 0, 0, width, colour, deep))

export interface SignLook {
  board?: string
  ink?: string
}

/** A board along the front of a shop with its name in the middle: any width, 11 tall. `wordsWide(words) + 8` is the narrowest that looks right. */
export function fascia(brush: Brush, x: number, y: number, width: number, words: string, { board = '#4F6FD0', ink = '#FFFFFF' }: SignLook = {}) {
  outlined(brush, board, x, y, width, 11)
  box(brush, 'rgba(255, 255, 255, 0.24)', x + 1, y + 1, width - 2, 1)
  box(brush, 'rgba(32, 18, 58, 0.24)', x + 1, y + 9, width - 2, 1)
  writeMiddle(brush, words, x, y + 3, width, ink)
}

/** The works’ own sign: plum letters on old cream with a brass foot, 17 tall. */
export function ironSign(brush: Brush, x: number, y: number, words: string, width = wordsWide(words) + 20) {
  outlined(brush, '#EFDCB8', x, y, width, 17)
  box(brush, CREAM, x + 1, y + 1, width - 2, 1)
  box(brush, '#C98622', x + 1, y + 14, width - 2, 2)
  writeMiddle(brush, words, x, y + 6, width, PLUM)
}

/** An enamel sign, cream in a dark frame, 15 tall. The tram stop’s, and the platform’s. */
export function enamelSign(brush: Brush, x: number, y: number, words: string, width = wordsWide(words) + 14) {
  outlined(brush, '#33456E', x, y, width, 15)
  box(brush, '#4F6FA8', x + 1, y + 1, width - 2, 1)
  box(brush, '#FFF3DC', x + 3, y + 3, width - 6, 9)
  writeMiddle(brush, words, x, y + 5, width, '#1F3B5E')
}

export type SignPicture = 'mug' | 'anchor' | 'letter' | 'fish' | 'cog'

const PICTURES: Record<SignPicture, { rows: string[], colours: Record<string, string> }> = {
  mug: { rows: ['.W.W....', '..W.W...', 'CCCCCC..', 'CCCCCCCC', 'CCCCCC.C', 'CCCCCCCC', 'cCCCCc..', '.cccc...'], colours: { W: '#C9B78E', C: CORAL, c: '#B23F3A' } },
  anchor: { rows: ['...KK...', '..K..K..', '...KK...', '.KKKKKK.', '...KK...', 'K..KK..K', 'KK.KK.KK', '.KKKKKK.'], colours: { K: '#33456E' } },
  letter: { rows: ['........', 'KKKKKKKK', 'KWWWWWWK', 'KKWWWWKK', 'KWKWWKWK', 'KWWKKWWK', 'KKKKKKKK', '........'], colours: { K: '#4F6FD0', W: '#FFFFFF' } },
  fish: { rows: ['........', '..BBB..B', '.BBBBBBB', 'BKBBBBB.', 'BBBBBBB.', '.BBBBBBB', '..BBB..B', '........'], colours: { B: '#4F8FCB', K: PLUM } },
  cog: { rows: ['..B..B..', '.BBBBBB.', 'BBB..BBB', '.B....B.', '.B....B.', 'BBB..BBB', '.BBBBBB.', '..B..B..'], colours: { B: '#C98622' } },
}

/** A little board on an iron arm, 18 by 20, with a picture on it: a mug, an anchor, a letter, a fish or a cog. */
export function hangingSign(brush: Brush, x: number, y: number, what: SignPicture, board = '#FFF3DC') {
  box(brush, '#33456E', x, y, 18, 2)
  box(brush, '#33456E', x, y - 1, 2, 6)
  box(brush, '#6F8FCB', x, y, 18, 1)
  for (const chain of [x + 5, x + 13])
    box(brush, PLUM, chain, y + 2, 1, 3)
  outlined(brush, board, x + 3, y + 5, 14, 14)
  box(brush, 'rgba(32, 18, 58, 0.16)', x + 4, y + 16, 12, 2)
  stamp(brush, PICTURES[what].rows, PICTURES[what].colours, x + 6, y + 8)
}

/** Your own house’s chimney, 17 by 14. Put its foot 6 or so below the ridge. */
export function chimney(brush: Brush, x: number, y: number, colour = '#C46A50') {
  outlined(brush, colour, x + 2, y + 2, 13, 13)
  box(brush, 'rgba(32, 18, 58, 0.18)', x + 11, y + 3, 3, 11)
  box(brush, 'rgba(32, 18, 58, 0.18)', x + 3, y + 7, 11, 1)
  outlined(brush, '#D9CFC0', x, y, 17, 4)
  box(brush, PLUM, x + 5, y, 7, 1)
  snowAlong(brush, x + 1, y + 1, 4, 2)
  snowAlong(brush, x + 12, y + 1, 4, 2)
}

const PUFFS = 4

/** Smoke in 3 frames, 16 by 28, its foot 3 to 6 along. For the `over` layer at the chimney’s x + 4 and feet at its y + 2, half a second a frame. */
export function paintSmoke(frame: number) {
  return picture(16, 28, (brush) => {
    // Each puff climbs a third of the way to where the next one was, so the third frame runs back into the first.
    for (let puff = PUFFS - 1; puff >= 0; puff--) {
      const risen = (puff + frame / 3) / PUFFS
      const size = 3 + Math.round(risen * 5)
      const x = 3 + Math.round(risen * 4 + Math.sin(risen * 7) * 1.5)
      const y = Math.round(24 - risen * 24)
      brush.globalAlpha = 0.85 - risen * 0.6
      oval(brush, '#C9C2DA', x, y, size, size)
      oval(brush, '#F4F0F8', x, y, size - 1, size - 1)
    }
    brush.globalAlpha = 1
  })
}

const BULBS = [YELLOW, '#FFFFFF', '#FF9A86', '#8FDFCC']

/** Fairground bulbs along a line, 6 apart, 2 by 2. `frame` 0 or 1 makes them take turns. Again for `paintLit`, where only the lit ones are painted. */
export function bulbs(brush: Brush, x: number, y: number, width: number, frame = 0, isLit = false) {
  for (let bulb = 0; bulb * 6 + 2 <= width; bulb++) {
    const isOn = (bulb + frame) % 2 === 0
    if (isOn || !isLit)
      box(brush, isOn ? BULBS[Math.floor(scatter(bulb, 3, 197) * 4)]! : '#C9A86A', x + bulb * 6, y, 2, 2)
  }
}

/** The arcade’s sign, 30 tall and any width: the name on black in a red frame with bulbs along it. */
export function lightsSign(brush: Brush, x: number, y: number, width: number, words: string, frame = 0) {
  outlined(brush, '#C2406B', x, y, width, 30)
  box(brush, '#E16E9A', x + 1, y + 1, width - 2, 2)
  box(brush, '#8E2A50', x + 1, y + 27, width - 2, 2)
  box(brush, '#2A1F3D', x + 6, y + 8, width - 12, 14)
  writeMiddle(brush, words, x, y + 12, width, '#FFE08A')
  bulbs(brush, x + 5, y + 4, width - 9, frame)
  bulbs(brush, x + 5, y + 24, width - 9, frame + 1)
}

/** The same sign after dark, for `paintLit`. */
export function lightsSignLit(brush: Brush, x: number, y: number, width: number, words: string, frame = 0) {
  writeMiddle(brush, words, x, y + 12, width, '#FFF3C4')
  bulbs(brush, x + 5, y + 4, width - 9, frame, true)
  bulbs(brush, x + 5, y + 24, width - 9, frame + 1, true)
}

/** Paint for a door, a sign or an awning, so a street has a few and not fifty. */
export const PAINTS = { yellow: YELLOW, coral: CORAL, teal: TEAL, blue: '#4F6FD0', green: '#2B8C7E', plum: '#5A5280', brown: '#7A4A33', red: '#C4603C', navy: '#33456E' }
