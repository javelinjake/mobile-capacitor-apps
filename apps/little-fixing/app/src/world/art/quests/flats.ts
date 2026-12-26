import type { Brush } from '../paint'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { paintNotes } from '../street/things'

/** Dev’s chess set, and the other half of Mrs Lall’s music box. */

function man(brush: Brush, colour: string, x: number, feet: number, tall = 5) {
  box(brush, PLUM, x - 1, feet - tall - 1, 5, tall + 2)
  box(brush, colour, x, feet - 2, 3, 2)
  box(brush, colour, x + 1, feet - tall, 1, tall)
}

/** A knight, looking left or right. */
function knight(brush: Brush, colour: string, x: number, feet: number, isLeft: boolean) {
  box(brush, PLUM, x - 1, feet - 8, 7, 9)
  box(brush, colour, x, feet - 2, 5, 2)
  box(brush, colour, x + 1, feet - 7, 3, 5)
  box(brush, colour, isLeft ? x : x + 4, feet - 5, 1, 2)
  box(brush, PLUM, isLeft ? x + 1 : x + 3, feet - 6, 1, 1)
}

/** On a stool by his bed, 22 by 28: one square with a sticky ring on it, or two knights nose to nose, or a cat that has won. */
export function paintChessSet(look: 'broken' | 'copy' | 'cat') {
  return picture(22, 28, (brush) => {
    shade(brush, 2, 25, 18, 3)
    for (const leg of [3, 15])
      outlined(brush, '#8A5A3C', leg, 18, 4, 9)
    outlined(brush, '#A2683A', 0, 10, 22, 10)
    for (let row = 0; row < 3; row++) {
      for (let across = 0; across < 6; across++)
        box(brush, (row + across) % 2 === 0 ? CREAM : '#7A4A33', 2 + across * 3, 11 + row * 2, 3, 2)
    }
    man(brush, '#5A5280', 2, 13)
    man(brush, '#5A5280', 17, 13, 6)
    if (look === 'broken') {
      knight(brush, CREAM, 11, 17, true)
      box(brush, YELLOW, 4, 15, 4, 1)
      box(brush, YELLOW, 4, 16, 1, 1)
      box(brush, YELLOW, 7, 16, 1, 1)
    }
    if (look === 'copy') {
      knight(brush, CREAM, 5, 17, false)
      knight(brush, CREAM, 12, 17, true)
    }
    if (look === 'cat') {
      knight(brush, CREAM, 14, 17, true)
      // Sitting up, with its tail round its feet, and a pawn on its side.
      box(brush, PLUM, 3, 4, 10, 14)
      for (const ear of [4, 9])
        box(brush, '#F2A03A', ear, 5, 2, 2)
      box(brush, '#F2A03A', 4, 7, 7, 4)
      box(brush, '#F2A03A', 5, 11, 6, 6)
      box(brush, '#C9742A', 10, 14, 2, 3)
      box(brush, PLUM, 5, 8, 1, 1)
      box(brush, PLUM, 9, 8, 1, 1)
      box(brush, CREAM, 6, 10, 3, 1)
      box(brush, CREAM, 6, 13, 3, 3)
    }
  })
}

/** The second drum on a little round table, 34 by 34. Mended it turns, in six frames, so you can see which way. Then it has the window to play to, or a small chair beside it. */
export function paintSecondDrum(look: 'broken' | 'mended' | 'street' | 'wren', frame = 0) {
  return picture(34, 34, (brush) => {
    shade(brush, 14, 31, 18, 3)
    outlined(brush, '#75273F', 21, 21, 4, 11)
    outlined(brush, '#8A4032', 17, 30, 12, 3)
    outlined(brush, '#A03A50', 13, 17, 20, 6)
    box(brush, '#CE5C64', 14, 18, 18, 1)
    // The drum, with a bump for every note.
    outlined(brush, '#7A4A33', 15, 13, 16, 6)
    outlined(brush, '#E9B13F', 16, 6, 14, 9)
    box(brush, '#FFE08A', 17, 7, 12, 1)
    for (let bump = 0; bump < 8; bump++)
      box(brush, '#8A661A', 18 + (bump * 5) % 11, 8 + (bump * 2 + (look === 'broken' ? 0 : frame)) % 6, 1, 1)
    if (look === 'broken') {
      box(brush, PLUM, 28, 9, 4, 1)
      return
    }
    for (const [x, y, colour] of [[29, 9, CREAM], [31, 13, CREAM], [28, 14, CREAM]] as const) {
      box(brush, PLUM, x - 1, y - 1, 5, 5)
      box(brush, colour, x, y, 3, 3)
      box(brush, PLUM, x + 1, y + 1, 1, 1)
    }
    if (look === 'street') {
      // A cloth with a fringe, for an audience.
      box(brush, TEAL, 14, 22, 18, 2)
      for (let tassel = 14; tassel < 32; tassel += 3)
        box(brush, YELLOW, tassel, 24, 1, 2)
      brush.drawImage(paintNotes(frame % 4), 0, 0)
    }
    if (look === 'wren') {
      outlined(brush, CORAL, 1, 16, 9, 9)
      box(brush, '#F78E7C', 2, 17, 7, 1)
      outlined(brush, CORAL, 1, 24, 11, 4)
      for (const leg of [1, 9])
        box(brush, PLUM, leg, 28, 2, 5)
      box(brush, '#F2B53A', 3, 22, 7, 3)
      // WREN, 4 o’clock. SCALES. BISCUIT.
      outlined(brush, CREAM, 14, 22, 10, 9)
      box(brush, CORAL, 16, 24, 6, 1)
      box(brush, '#8B83B0', 16, 26, 5, 1)
      box(brush, '#8B83B0', 16, 28, 4, 1)
    }
  })
}
