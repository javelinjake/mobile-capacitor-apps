import type { PrinterLook } from './printer'
import { icon } from './icons'
import { box, outlined, picture, PLUM } from './paint'
import { paintPrinter } from './printer'

/** The shelf by your printers, with what is on it. 32 by 36. */
export function paintShelf(parts: string[]) {
  return picture(32, 36, (brush) => {
    outlined(brush, '#C99A5B', 0, 0, 32, 36)
    for (const y of [2, 18]) {
      box(brush, '#8A6238', 2, y, 28, 14)
      box(brush, '#E3B878', 1, y + 14, 30, 2)
    }
    parts.forEach((part, index) => brush.drawImage(icon(part), 2 + (index % 2) * 14, index < 2 ? 3 : 19))
  })
}

/** A workbench with a socket for the travelling printer, and the printer once it is on it. 40 by 44. */
export function paintBench(look: PrinterLook | 'empty', part: string | null, made: number) {
  return picture(40, 44, (brush) => {
    outlined(brush, '#C99A5B', 0, 26, 40, 8)
    box(brush, '#E3B878', 1, 27, 38, 2)
    for (const leg of [3, 33])
      outlined(brush, '#8A6238', leg, 33, 4, 11)
    // The socket.
    box(brush, PLUM, 30, 30, 5, 3)
    if (look !== 'empty')
      brush.drawImage(paintPrinter('travelling', look, part, made), 5, -5)
  })
}
