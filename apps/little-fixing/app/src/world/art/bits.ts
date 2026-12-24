import { box, CORAL, CREAM, outlined, picture, PLUM, stamp } from './paint'

/** The small things that move: the bubble over your head, what you carry, the cat, the printer's work. */

/** "A will do something here." */
export function paintBubble() {
  return picture(12, 12, (brush) => {
    outlined(brush, '#FFE08A', 0, 0, 12, 11)
    box(brush, PLUM, 5, 11, 2, 1)
    stamp(brush, [
      '.KK.',
      'K..K',
      'K..K',
      'KKKK',
      'K..K',
      'K..K',
    ], { K: PLUM }, 4, 2)
  })
}

/** The gate handle: a T with a square end. */
export function paintHandle() {
  return picture(12, 11, brush => stamp(brush, [
    '.KKKKKKKKKK.',
    'KhhhhhhhhhhK',
    'KCCCCCCCCCCK',
    'KccccccccccK',
    '.KKKKCcKKKK.',
    '....KCcK....',
    '....KCcK....',
    '....KCcK....',
    '....KCcK....',
    '....KccK....',
    '.....KK.....',
  ], { K: PLUM, h: '#FF9A86', C: CORAL, c: '#B23F3A' }))
}

export function paintShadow() {
  return picture(12, 3, (brush) => {
    box(brush, 'rgba(32, 18, 58, 0.24)', 1, 0, 10, 3)
    box(brush, 'rgba(32, 18, 58, 0.24)', 0, 1, 1, 1)
    box(brush, 'rgba(32, 18, 58, 0.24)', 11, 1, 1, 1)
  })
}

/** One puff of dust: big, then small. */
export const paintDust = () => [3, 2, 1].map(size => picture(3, 3, brush => box(brush, CREAM, 0, 0, size, size)))

/** Four frames: tail one way, tail the other, a blink, and a stretch of the ears. */
export function paintCat(): HTMLCanvasElement[] {
  const colours = { K: PLUM, O: '#E2953C', o: '#B56C1E', C: '#F7C778' }
  const body = [
    '...KK....K..K...',
    '..KOOK..KOKKOK..',
    '.KOOK...KOOOOOK.',
    '.KOK....KOOOOOK.',
    '.KOKKKKKKOKOKOK.',
    '.KOOOoOoOOCCCOK.',
    '.KOOOoOoOOOOOK..',
    '..KOOoOoOOOOK...',
    '..KOOOOOOOOK....',
    '..KOOKKKOOOK....',
    '..KOOK.KOOK.....',
    '...KK...KK......',
  ]
  const blinking = body.map((row, index) => index === 4 ? '.KOKKKKKKOOOOOK.' : row)
  const tail = body.map((row, index) => index === 0 ? '.........K..K...' : index === 1 ? '.KKK....KOKKOK..' : index === 2 ? 'KOOK....KOOOOOK.' : index === 3 ? 'KOOK....KOOOOOK.' : row)
  return [body, tail, blinking].map(rows => picture(16, 12, brush => stamp(brush, rows, colours)))
}

export type PrinterLook = 'idle' | 'printing' | 'ready'
/** How many heights of half-made handle there are to show. */
export const PRINT_STAGES = 6

/** The printer on the desk. `made` is how many slices of the handle are done, and `head` where the nozzle is. */
export function paintPrinter(look: PrinterLook, made: number, head: number): HTMLCanvasElement {
  return picture(26, 34, (brush) => {
    outlined(brush, '#5A5280', 1, 0, 24, 28)
    box(brush, '#7A72A4', 2, 1, 22, 1)
    box(brush, '#3A3458', 3, 5, 20, 21)
    box(brush, '#4A4370', 4, 6, 18, 14)
    // The rail and the nozzle, which sinks out of the way as the part grows.
    const rail = 13 - Math.min(made, PRINT_STAGES)
    const nozzle = look === 'printing' ? 5 + head : 5
    box(brush, '#8F86BC', 4, rail - 4, 18, 1)
    box(brush, '#F0EAFA', nozzle, rail - 6, 5, 4)
    box(brush, CORAL, nozzle + 1, rail - 6, 2, 1)
    box(brush, '#E9B13F', nozzle + 2, rail - 2, 1, 1)
    // The bed, and the handle standing on its stalk.
    box(brush, '#FFE08A', 3, 20, 20, 2)
    box(brush, '#E9B13F', 3, 22, 20, 4)
    for (let slice = 0; slice < made; slice++) {
      const isTop = slice >= 4
      box(brush, slice % 2 === 0 ? CORAL : '#D2503F', isTop ? 7 : 11, 19 - slice, isTop ? 12 : 4, 1)
    }
    outlined(brush, '#F0EAFA', 0, 25, 26, 9)
    box(brush, CREAM, 1, 26, 24, 1)
    box(brush, '#BFB6D8', 1, 31, 24, 2)
    box(brush, '#3A3458', 4, 28, 9, 3)
    box(brush, look === 'ready' ? '#5BE0A0' : look === 'printing' ? '#F2B53A' : '#6B6090', 19, 28, 3, 2)
  })
}
