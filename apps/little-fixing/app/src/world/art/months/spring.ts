import { line, oval } from '../kit/shapes'
import { box, CORAL, picture, PLUM, shade, stamp, TEAL, YELLOW } from '../paint'

/** What March and April get out, or let out. */

const LAMB = {
  up: ['..KK..........', '.KNNK.KKKKKK..', 'KNkNNKWWWWWWK.', 'KNNNNWWWWWWWWK', '.KKKWWWWWWWWWK', '...KWWWWWWWwWK', '...KwWWWWWwwK.', '....KKKKKKKK..', '....NK....NK..', '....NK....NK..', '....KK....KK..'],
  down: ['..............', '......KKKKKK..', '.....KWWWWWWK.', '....KWWWWWWWWK', '.KKKWWWWWWWWWK', 'KNNNWWWWWWWwWK', 'KNkNKwWWWWwwK.', '.KNNKKKKKKKK..', '..KKNK....NK..', '....NK....NK..', '....KK....KK..'],
}

/** April. Black in the face and new to all this: 14 by 14, up or having a look at the grass. */
export function paintLamb(isUp: boolean) {
  return picture(16, 14, (brush) => {
    shade(brush, 3, 11, 12, 3, 0.2)
    stamp(brush, isUp ? LAMB.up : LAMB.down, { K: PLUM, N: '#4A4058', k: '#FFFFFF', W: '#FFFDF4', w: '#DCD3DE' }, 0, isUp ? 1 : 2)
  })
}

const BROLLY = { red: [CORAL, '#FF9A86', '#B23F3A'], yellow: [YELLOW, '#FFE08A', '#C98622'], teal: [TEAL, '#8FD6CC', '#1E6B62'] } as const

/** Open, and put down on its side to dry, 34 by 30: half a circle leaning over, five panels, and a handle in the grass. */
export function paintUmbrella(colour: keyof typeof BROLLY = 'red') {
  const [face, light, dark] = BROLLY[colour]
  const [middleX, middleY, reach] = [17, 17, 14]
  // Which way its top points: up, and over to the left.
  const [topX, topY] = [-0.62, -0.785]
  const panelAt = (x: number, y: number) => {
    const [across, down] = [x + 0.5 - middleX, y + 0.5 - middleY]
    const along = across * topX + down * topY
    const side = across * -topY + down * topX
    const angle = Math.atan2(along, side) / Math.PI
    const isIn = Math.hypot(across, down) <= reach && along > Math.abs(Math.sin(angle * Math.PI * 5)) * 2.4 - 1.2
    return isIn ? Math.floor(angle * 5) : null
  }
  return picture(36, 31, (brush) => {
    shade(brush, 3, 26, 30, 4)
    line(brush, PLUM, middleX, middleY, 28, 26, 3)
    line(brush, '#C99A5B', middleX + 1, middleY + 1, 28, 27)
    line(brush, PLUM, 28, 26, 32, 24, 3)
    line(brush, '#C99A5B', 29, 27, 32, 25)
    for (let y = 0; y < 31; y++) {
      for (let x = 0; x < 36; x++) {
        const panel = panelAt(x, y)
        if (panel !== null)
          box(brush, [dark, face, light, face, light][Math.min(4, Math.max(0, panel))]!, x, y, 1, 1)
        else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([left, up]) => panelAt(x + left!, y + up!) !== null))
          box(brush, PLUM, x, y, 1, 1)
      }
    }
    box(brush, PLUM, 7, 4, 2, 3)
    // What has run off it.
    oval(brush, 'rgba(143, 193, 232, 0.6)', 4, 27, 16, 2)
  })
}

/** Somebody has the other end: 26 by 44, 2 frames of its tail. */
export function paintKite(frame: number) {
  return picture(30, 50, (brush) => {
    for (let row = 0; row < 22; row++) {
      const reach = row < 9 ? row + 1 : Math.max(1, Math.round((22 - row) * 0.75))
      box(brush, PLUM, 13 - reach - 1, row, reach * 2 + 2, 1)
      box(brush, row < 9 ? CORAL : YELLOW, 13 - reach, row, reach, 1)
      box(brush, row < 9 ? YELLOW : CORAL, 13, row, reach, 1)
    }
    for (let knot = 0; knot < 24; knot++) {
      const x = 13 + Math.round(Math.sin(knot / 3 + frame * Math.PI) * 4)
      box(brush, PLUM, x, 22 + knot, 1, 1)
      if (knot % 6 === 3) {
        box(brush, knot % 12 === 3 ? TEAL : CORAL, x - 3, 21 + knot, 3, 3)
        box(brush, knot % 12 === 3 ? TEAL : CORAL, x + 1, 21 + knot, 3, 3)
      }
    }
  })
}
