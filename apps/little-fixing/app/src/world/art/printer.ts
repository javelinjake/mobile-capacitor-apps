import type { Printer } from '@ld/little-fixing-core'
import { icon, ICON_SIZE } from './icons'
import { box, CORAL, CREAM, outlined, picture } from './paint'

/** Your printers, with whatever they are making growing on the bed. */

export type PrinterLook = 'idle' | 'printing' | 'ready'
/** It grows a row at a time. */
export const PRINT_STAGES = ICON_SIZE
/** How many rows of a print are done. */
export const rowsMade = ({ left, takes }: { left: number, takes: number }): number => Math.floor((1 - left / takes) * PRINT_STAGES)
/** Where the rail is, up from the feet of the printer, before there is anything under it. */
export const RAIL_UP = { small: 14, large: 16 } as const
export const RAIL_WIDE = { small: 18, large: 34 } as const
const LIGHTS = { idle: '#6B6090', printing: '#F2B53A', ready: '#5BE0A0' }

/** The small one, 26 by 34. `made` is how many rows of the part are done. */
function paintSmall(look: PrinterLook, part: string | null, made: number): HTMLCanvasElement {
  return picture(26, 34, (brush) => {
    outlined(brush, '#5A5280', 1, 0, 24, 28)
    box(brush, '#7A72A4', 2, 1, 22, 1)
    box(brush, '#3A3458', 3, 3, 20, 23)
    box(brush, '#4A4370', 4, 4, 18, 16)
    growing(brush, part, made, 6, 20)
    box(brush, '#FFE08A', 3, 20, 20, 2)
    box(brush, '#E9B13F', 3, 22, 20, 4)
    outlined(brush, '#F0EAFA', 0, 25, 26, 9)
    box(brush, CREAM, 1, 26, 24, 1)
    box(brush, '#BFB6D8', 1, 31, 24, 2)
    box(brush, '#3A3458', 4, 28, 9, 3)
    box(brush, LIGHTS[look], 19, 28, 3, 2)
  })
}

/** The large one, 42 by 46: the same, for things that would not fit in the other. */
function paintLarge(look: PrinterLook, part: string | null, made: number): HTMLCanvasElement {
  return picture(42, 46, (brush) => {
    outlined(brush, '#3E7F8C', 1, 0, 40, 39)
    box(brush, '#64A8B4', 2, 1, 38, 1)
    box(brush, '#24435A', 4, 4, 34, 33)
    box(brush, '#2F5670', 5, 5, 32, 24)
    growing(brush, part, made, 14, 30)
    box(brush, '#FFE08A', 4, 30, 34, 2)
    box(brush, '#E9B13F', 4, 32, 34, 5)
    outlined(brush, '#F0EAFA', 0, 36, 42, 10)
    box(brush, CREAM, 1, 37, 40, 1)
    box(brush, '#BFB6D8', 1, 43, 40, 2)
    box(brush, '#24435A', 5, 39, 15, 4)
    box(brush, LIGHTS[look], 33, 39, 4, 3)
  })
}

/** From the bottom row up, as it comes off a printer. */
function growing(brush: CanvasRenderingContext2D, part: string | null, made: number, x: number, bed: number) {
  if (part && made > 0)
    brush.drawImage(icon(part), 0, ICON_SIZE - made, ICON_SIZE, made, x, bed - made, ICON_SIZE, made)
}

export function paintPrinter(kind: Printer['kind'], look: PrinterLook, part: string | null, made: number): HTMLCanvasElement {
  return kind === 'large' ? paintLarge(look, part, made) : paintSmall(look, part, made)
}

/** The rail, and the nozzle somewhere along it. It is drawn just above whatever is being made. */
export function paintNozzle(wide: number, along: number): HTMLCanvasElement {
  return picture(wide, 6, (brush) => {
    box(brush, '#8F86BC', 0, 2, wide, 1)
    const nozzle = 1 + along
    box(brush, '#F0EAFA', nozzle, 0, 5, 4)
    box(brush, CORAL, nozzle + 1, 0, 2, 1)
    box(brush, '#E9B13F', nozzle + 2, 4, 1, 2)
  })
}
