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

/** Over somebody who has something to tell you. */
export function paintWant() {
  return picture(11, 11, (brush) => {
    outlined(brush, CREAM, 0, 0, 11, 9)
    box(brush, PLUM, 4, 9, 3, 1)
    box(brush, CREAM, 5, 8, 1, 1)
    box(brush, PLUM, 5, 10, 1, 1)
    for (const x of [2, 5, 8])
      box(brush, CORAL, x, 4, 1, 1)
    for (const x of [2, 5, 8])
      box(brush, CORAL, x, 3, 1, 1)
  })
}

/** One step on the way to wherever is next: a left foot, or a right. */
export function paintFootprint(isLeft: boolean) {
  return picture(8, 8, (brush) => {
    const x = isLeft ? 1 : 5
    box(brush, CREAM, x, 2, 2, 3)
    box(brush, CREAM, x, 6, 2, 1)
  })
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
