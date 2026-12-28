import type { Brush } from '../paint'
import { paintGull } from '../harbour/chips'
import { dressNow, puddlesOn } from '../kit/months'
import { line, oval, roundThing, sprinkle } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, YELLOW } from '../paint'
import { note } from './bits'

/** What the side quests leave on the quay, on Mags’s bollard and by Dov’s door. */

/** The gull at work, 19 by 13: one chip, from a counter with a lot of chips on it. */
export function paintGullAtWork() {
  return picture(19, 13, (brush) => {
    brush.drawImage(paintGull('standing'), 0, 2)
    box(brush, PLUM, 12, 5, 7, 4)
    box(brush, YELLOW, 13, 6, 5, 2)
  })
}

const OWL = [
  '.B........B.',
  '.BB......BB.',
  '.BBBBBBBBBB.',
  'BBYYYBBYYYBB',
  'BYYKYYYYKYYB',
  'BYYKYYYYKYYB',
  'BBYYYOOYYYBB',
  'BBBBBOOBBBBB',
  'BZLZLZLZLZLB',
  'BLZLZLZLZLZB',
  'BZLZLZLZLZLB',
  'BBLZLZLZLZBB',
  '.BBBBBBBBBB.',
  '...OO..OO...',
]
const DECOY = [
  '...WWWW.....',
  '..WWKWWW....',
  'YYWWWWWW....',
  '.YYWWWWW....',
  '...WWWWWW...',
  '..WWWGGGGG..',
  '.WWWWGGGGGGG',
  '.WWWWWGGGDDD',
  '.WWWWWWWWW..',
  '..WWWWWWW...',
  '....YY......',
]
const BIRD = { B: '#8A5A3C', Y: YELLOW, K: PLUM, O: '#E8641C', Z: '#C9906A', L: '#F6E7C8', W: '#FFFFFF', G: '#A9B4C2', D: '#5B6478' }

/** Stamped with a plum line all round it. */
function outlinedStamp(brush: Brush, rows: readonly string[], x: number, y: number) {
  const dark = Object.fromEntries(Object.keys(BIRD).map(letter => [letter, PLUM]))
  for (const [across, down] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const)
    stamp(brush, rows, dark, x + across, y + down)
  stamp(brush, rows, BIRD, x, y)
}

/** A pole at the end of Kit’s counter, 32 by 50. With an owl on it, or a plastic gull and somebody who has come to see it. */
export function paintPerch(look: 'broken' | 'owl' | 'gull', isLooking = false) {
  return picture(32, 50, (brush) => {
    shade(brush, 2, 47, 12, 3)
    outlined(brush, '#4A5A80', 3, 45, 9, 4)
    box(brush, PLUM, 5, 14, 5, 32)
    box(brush, '#C9D3DF', 6, 14, 3, 31)
    box(brush, '#FFFFFF', 6, 14, 1, 31)
    if (look === 'broken') {
      outlined(brush, '#98A1B3', 4, 13, 7, 3)
      return
    }
    outlinedStamp(brush, look === 'owl' ? OWL : DECOY, 1, look === 'owl' ? 2 : 5)
    if (look === 'gull') {
      // A small portion, on a napkin, between the two of them.
      brush.drawImage(paintGull(isLooking ? 'looking' : 'standing'), 18, 37)
      outlined(brush, CREAM, 11, 44, 9, 5)
      box(brush, YELLOW, 13, 45, 1, 2)
      box(brush, YELLOW, 15, 44, 1, 3)
      box(brush, YELLOW, 17, 45, 1, 2)
    }
    else {
      // Kept for later, out of its sight.
      box(brush, PLUM, 12, 45, 7, 4)
      box(brush, YELLOW, 13, 46, 5, 2)
    }
  })
}

function bottle(brush: Brush, x: number, y: number) {
  outlined(brush, '#48B06E', x + 2, y + 4, 5, 6)
  outlined(brush, '#48B06E', x, y + 8, 9, 12)
  box(brush, '#48B06E', x + 3, y + 7, 3, 3)
  box(brush, '#A8E8B4', x + 1, y + 10, 1, 8)
  outlined(brush, CREAM, x + 3, y + 10, 5, 8)
  box(brush, '#B98F3E', x + 4, y + 12, 2, 2)
}

/** On its side in the sand, 24 by 12, with a letter in it. */
export function paintBottleOnSand() {
  return picture(24, 12, (brush) => {
    shade(brush, 1, 9, 22, 3)
    outlined(brush, '#48B06E', 0, 2, 15, 9)
    outlined(brush, '#48B06E', 13, 4, 8, 5)
    box(brush, '#48B06E', 12, 5, 3, 3)
    box(brush, '#A8E8B4', 1, 3, 12, 1)
    outlined(brush, CREAM, 3, 4, 9, 5)
    box(brush, '#B98F3E', 5, 6, 3, 1)
    box(brush, '#F7E3B0', 18, 9, 5, 2)
  })
}

/** Standing on a bollard, 17 by 26. Afterwards a bow, or only the ring where it stood, and what Mags looks for it with. */
export function paintBottle(look: 'broken' | 'mended' | 'send' | 'keep') {
  return picture(17, 26, (brush) => {
    if (look === 'send') {
      oval(brush, '#E3E6F2', 2, 21, 13, 5)
      oval(brush, '#4A5A80', 4, 22, 9, 3)
      for (const side of [4, 10]) {
        outlined(brush, '#7A4A33', side, 13, 5, 9)
        outlined(brush, '#8FC2EA', side, 11, 5, 4)
      }
      box(brush, YELLOW, 8, 16, 3, 2)
      return
    }
    bottle(brush, 4, 5)
    if (look === 'broken')
      return
    outlined(brush, '#FFA765', 5, 4, 7, 4)
    outlined(brush, '#E8641C', 6, 7, 5, 3)
    if (look === 'keep') {
      box(brush, PLUM, 1, 13, 15, 5)
      box(brush, CORAL, 4, 14, 9, 2)
      outlined(brush, CORAL, 0, 11, 7, 6)
      outlined(brush, CORAL, 10, 11, 7, 6)
      outlined(brush, '#F78E7C', 6, 12, 5, 5)
    }
  })
}

const FISH = ['.FFFF..F', 'FKFFFFFF', 'FFFFFFFF', '.FFFF..F']
const SHOAL = ['#FFD34D', '#F78E7C', '#8FD6CC', '#F6A8C6', '#A9B9F8', '#FFA765']
const STEPS = 6

/** The steps up from the harbour, 44 by 80, laid on the stone: ice and little signs, or a grip to a step. */
export function paintSteps(look: 'broken' | 'waves' | 'fish') {
  return picture(44, 80, (brush) => {
    if (look === 'broken') {
      // It is ice while there is ice. Noor would like them seen to in July as well.
      if (puddlesOn(dressNow()) === 'ice') {
        sprinkle(1, 1, 40, 70, { every: 9, chance: 0.8, salt: 71 }, (x, y, roll) => {
          box(brush, 'rgba(225, 245, 252, 0.8)', x, y, 4 + Math.floor(roll * 6), 2)
          box(brush, '#FFFFFF', x + 1, y, 2, 1)
        })
      }
      // MIND THIS STEP. They slipped.
      for (const [x, y] of [[8, 66], [15, 69], [11, 72], [22, 71]] as const) {
        outlined(brush, CREAM, x, y, 11, 6)
        box(brush, CORAL, x + 2, y + 2, 6, 1)
      }
      return
    }
    for (let step = 0; step < STEPS; step++) {
      const y = 3 + step * 13
      outlined(brush, look === 'waves' ? '#4F8FCB' : '#33456E', 1, y, 42, 10)
      for (const screw of [3, 39])
        box(brush, '#C9CED8', screw, y + 1, 1, 1)
      if (look === 'waves') {
        for (let across = 0; across < 38; across++) {
          const up = [0, 1, 2, 2, 1, 0][across % 6]!
          box(brush, '#D3EEF6', 3 + across, y + 3 - up + 1, 1, 1)
          box(brush, '#8CC9E6', 3 + across, y + 7 - up + 1, 1, 1)
        }
      }
      else {
        const swims = step % 2 === 0 ? FISH : FISH.map(row => [...row].reverse().join(''))
        stamp(brush, swims, { F: SHOAL[step]!, K: PLUM }, 9 + (step * 7) % 18, y + 3)
        box(brush, '#D3EEF6', 7 + (step * 7) % 18, y + 2, 1, 1)
        box(brush, '#D3EEF6', 5 + (step * 7) % 18, y + 4, 1, 1)
      }
    }
  })
}

/** Page nine, 16 by 12, under a very clean stone. */
export function paintPageNine() {
  return picture(16, 12, (brush) => {
    shade(brush, 1, 9, 14, 3)
    outlined(brush, CREAM, 0, 1, 15, 10)
    for (const row of [3, 5, 7])
      box(brush, '#4B6BE0', 2, row, row === 7 ? 4 : 6, 1)
    roundThing(brush, '#B6B9CF', 8, 4, 8, 7)
    box(brush, '#E3E6F2', 10, 5, 3, 1)
  })
}

/** Dov’s bell on its spring, 26 by 34. Broken it goes ting at nobody. Then it has a red clapper: with a tassel and nothing to say, or with one good note. */
export function paintShopBell(look: 'broken' | 'hush' | 'tune', frame = 0) {
  return picture(26, 34, (brush) => {
    shade(brush, 6, 31, 12, 3)
    outlined(brush, '#33456E', 7, 29, 9, 4)
    outlined(brush, '#5A5280', 10, 3, 3, 27)
    box(brush, PLUM, 11, 1, 9, 4)
    box(brush, '#98A1B3', 12, 2, 7, 1)
    const swing = look === 'hush' ? 0 : frame % 2
    box(brush, PLUM, 17, 4, 1, 3)
    outlined(brush, '#E9B13F', 14 - swing, 6, 8, 7)
    outlined(brush, '#E9B13F', 12 - swing, 11, 12, 5)
    box(brush, '#FFE08A', 15 - swing, 7, 2, 7)
    if (look === 'broken') {
      box(brush, PLUM, 17 - swing, 16, 1, 3)
      outlined(brush, '#98A1B3', 15 - swing, 18, 5, 4)
      for (const [x, y] of [[8, 7], [7, 11], [24, 6]] as const)
        box(brush, '#FFFFFF', x, y, 2, 1)
      return
    }
    outlined(brush, CORAL, 15 - swing, 15, 6, 5)
    box(brush, '#F78E7C', 16 - swing, 16, 2, 1)
    if (look === 'hush') {
      box(brush, PLUM, 16, 19, 4, 7)
      box(brush, CORAL, 17, 19, 2, 6)
      // A small dark cloth over the top of it.
      outlined(brush, '#4F6FA8', 13, 4, 10, 5)
      line(brush, '#8FA3E8', 15, 6, 20, 6)
    }
    else {
      note(brush, 1, 5 - swing, YELLOW)
      note(brush, 3, 17 + swing, '#8FD6CC')
    }
  })
}
