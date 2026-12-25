import type { Brush } from '../paint'
import { write, writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { vegetables } from '../kit/vegetables'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** What stands about on the hill, and Ida's things by her door. */

const WOOD = { light: '#C99A5B', face: '#A2784A', dark: '#7A5531' }

/** By the door, 18 by 34. Her coat on its hook and the stick under it, not used in years. Then only the hook, and a board. */
export function paintStick(look: string) {
  return picture(18, 34, (brush) => {
    // The hook, on a bit of board.
    outlined(brush, WOOD.face, 2, 1, 14, 5)
    box(brush, WOOD.light, 3, 2, 12, 1)
    if (look === 'cracked') {
      // She has gone without it.
      stick(brush)
      outBoard(brush, 1)
      return
    }
    if (look !== 'broken') {
      outBoard(brush, Number(look))
      return
    }
    coat(brush)
    stick(brush)
    // A cobweb from the stick to the wall.
    for (const [x, y, wide, tall] of [[15, 12, 3, 1], [15, 16, 3, 1], [16, 10, 1, 8], [17, 20, 1, 1]] as const)
      box(brush, 'rgba(255, 255, 255, 0.75)', x, y, wide, tall)
  })
}

/** Its handle hooked over nothing, and nothing on the end of it. */
function stick(brush: Brush) {
  shade(brush, 9, 31, 9, 3, 0.3)
  line(brush, PLUM, 12, 9, 12, 31, 4)
  line(brush, '#B87A3E', 13, 9, 13, 30, 2)
  line(brush, '#DCA05C', 13, 9, 13, 30, 1)
  box(brush, PLUM, 6, 6, 9, 4)
  box(brush, '#B87A3E', 7, 7, 8, 2)
  box(brush, PLUM, 5, 7, 3, 5)
  box(brush, '#B87A3E', 6, 8, 1, 3)
  box(brush, '#F0EAFA', 13, 29, 2, 2)
}

function coat(brush: Brush) {
  outlined(brush, '#4E7A5C', 1, 5, 11, 20)
  box(brush, '#6B9A78', 2, 6, 3, 17)
  box(brush, '#38604A', 9, 7, 2, 17)
  box(brush, CORAL, 4, 5, 5, 3)
  for (const button of [11, 15, 19])
    box(brush, '#F2D279', 6, button, 1, 1)
}

/** It swings a bit: 0 to 2. */
function outBoard(brush: Brush, swing: number) {
  const lean = swing - 1
  line(brush, PLUM, 9, 5, 4 + lean, 12)
  line(brush, PLUM, 9, 5, 14 + lean, 12)
  outlined(brush, CREAM, lean + 1, 12 + Math.abs(lean), 17 - Math.abs(lean), 11)
  write(brush, 'Out', 3 + lean, 15 + Math.abs(lean), '#B23F3A')
}

const CUSHION = { hers: { face: CORAL, light: '#F78E7C', dark: '#B23F3A' }, yours: { face: TEAL, light: '#48BDAA', dark: '#1E7470' } }

/** The back of the seat for two, 48 by 22, and a cushion at each end. One is still in its wrapper, until somebody comes. */
export function paintSeatBack(isWrapped: boolean) {
  return picture(48, 22, (brush) => {
    shade(brush, 0, 18, 48, 4, 0.3)
    outlined(brush, WOOD.face, 0, 0, 48, 6)
    box(brush, WOOD.light, 1, 1, 46, 1)
    outlined(brush, WOOD.dark, 0, 6, 48, 6)
    box(brush, WOOD.face, 1, 7, 46, 1)
    cushion(brush, 3, 3, CUSHION.hers, false)
    cushion(brush, 33, isWrapped ? 1 : 3, CUSHION.yours, isWrapped)
  })
}

function cushion(brush: Brush, x: number, y: number, { face, light, dark }: typeof CUSHION['hers'], isWrapped: boolean) {
  outlined(brush, face, x, y, 12, isWrapped ? 12 : 10)
  box(brush, light, x + 1, y + 1, 10, 2)
  box(brush, dark, x + 1, y + (isWrapped ? 9 : 7), 10, 2)
  if (!isWrapped)
    return
  // The wrapper catches the light, and has a bow on.
  box(brush, '#E8F8FF', x + 2, y + 2, 1, 6)
  box(brush, '#E8F8FF', x + 8, y + 3, 1, 4)
  box(brush, YELLOW, x + 5, y + 1, 2, 10)
  box(brush, YELLOW, x + 3, y + 1, 6, 2)
}

/** The front of the seat, 48 by 12. It goes in front of whoever is sitting on it. */
export function paintSeatFront() {
  return picture(48, 12, (brush) => {
    for (const leg of [3, 40])
      outlined(brush, '#33456E', leg, 4, 5, 8)
    outlined(brush, WOOD.light, 0, 0, 48, 6)
    box(brush, WOOD.face, 1, 4, 46, 1)
  })
}

/** On a pole, 26 by 44. North is to the left. `way` is 0 for north, and round from there: 1 is away from you, 2 is right, 3 is at you. */
export function paintWeathercock(way: number) {
  return picture(26, 44, (brush) => {
    shade(brush, 8, 41, 11, 3, 0.3)
    outlined(brush, '#33456E', 11, 14, 4, 29)
    box(brush, '#4F6FA8', 12, 15, 1, 27)
    outlined(brush, '#33456E', 9, 39, 8, 5)
    // The arms never move.
    box(brush, PLUM, 4, 21, 18, 2)
    write(brush, 'N', 0, 24, PLUM)
    write(brush, 'S', 21, 24, PLUM)
    if (way % 2 === 0)
      cockAcross(brush, way === 0)
    else
      cockEnd(brush, way === 3)
  })
}

function cockAcross(brush: Brush, isLeft: boolean) {
  const at = (x: number, wide: number) => isLeft ? 26 - x - wide : x
  const put = (colour: string, x: number, y: number, wide: number, tall: number) => box(brush, colour, at(x, wide), y, wide, tall)
  // The tail, the body, the neck and the head.
  put(PLUM, 3, 2, 8, 10)
  put(CORAL, 4, 3, 6, 3)
  put('#B23F3A', 4, 6, 5, 4)
  put(PLUM, 7, 7, 12, 7)
  put(YELLOW, 8, 8, 10, 5)
  put('#FFE08A', 9, 8, 7, 1)
  put(PLUM, 15, 2, 7, 8)
  put(YELLOW, 16, 3, 5, 7)
  put(CORAL, 16, 0, 5, 3)
  put(PLUM, 19, 4, 1, 1)
  put('#F08A3C', 22, 5, 3, 2)
}

/** From behind, or from the front: narrow, and all comb. */
function cockEnd(brush: Brush, isFacing: boolean) {
  outlined(brush, YELLOW, 9, 5, 8, 10)
  box(brush, '#FFE08A', 10, 6, 2, 7)
  box(brush, CORAL, 11, 1, 4, 5)
  box(brush, PLUM, 10, 2, 1, 3)
  box(brush, PLUM, 15, 2, 1, 3)
  if (isFacing) {
    box(brush, PLUM, 11, 8, 1, 1)
    box(brush, PLUM, 14, 8, 1, 1)
    box(brush, '#F08A3C', 12, 9, 2, 2)
    return
  }
  box(brush, CORAL, 11, 8, 4, 6)
  box(brush, '#B23F3A', 12, 9, 2, 5)
}

/** “I. MARLOW” on a box on a post, 40 by 36. */
export function paintLetterbox() {
  return picture(44, 36, (brush) => {
    shade(brush, 14, 32, 18, 4, 0.3)
    outlined(brush, WOOD.face, 19, 14, 7, 21)
    box(brush, WOOD.light, 20, 15, 1, 19)
    outlined(brush, CORAL, 8, 0, 28, 15)
    box(brush, '#F78E7C', 9, 1, 26, 2)
    box(brush, '#B23F3A', 9, 12, 26, 2)
    box(brush, PLUM, 13, 5, 18, 2)
    outlined(brush, CREAM, 0, 17, 44, 9)
    writeMiddle(brush, 'I. Marlow', 0, 19, 44, '#5B3426')
  })
}

/** “SLOWLY”. 32 by 22. */
export function paintMilestone() {
  return picture(34, 22, (brush) => {
    shade(brush, 0, 18, 34, 4, 0.3)
    outlined(brush, '#BDB3AF', 2, 2, 30, 18)
    oval(brush, PLUM, 2, 0, 30, 12)
    oval(brush, '#D6CFC9', 3, 1, 28, 12)
    box(brush, '#D6CFC9', 3, 6, 28, 12)
    box(brush, '#EDE7E2', 6, 2, 16, 1)
    writeMiddle(brush, 'Slowly', 3, 8, 28, '#5A4A5E')
    box(brush, '#79C267', 2, 17, 7, 3)
    box(brush, '#5FA952', 25, 18, 6, 2)
  })
}

/** A stump with a cup on it, 24 by 24. */
export function paintStump() {
  return picture(24, 24, (brush) => {
    shade(brush, 0, 20, 24, 4, 0.3)
    outlined(brush, '#7A4A33', 3, 11, 18, 12)
    box(brush, '#5B3426', 15, 12, 5, 10)
    roundThing(brush, '#D9AA7C', 2, 7, 20, 9)
    oval(brush, '#C48F62', 6, 9, 12, 5)
    oval(brush, '#D9AA7C', 9, 10, 6, 3)
    outlined(brush, '#F0EAFA', 8, 1, 8, 9)
    box(brush, '#FFFFFF', 9, 2, 2, 6)
    box(brush, '#8A5A3C', 10, 2, 4, 1)
    box(brush, PLUM, 16, 3, 2, 1)
    box(brush, PLUM, 17, 4, 1, 2)
    box(brush, PLUM, 16, 6, 2, 1)
  })
}

/** Four in a dead straight line, 64 by 12. */
export function paintMolehills() {
  return picture(64, 12, (brush) => {
    for (let hill = 0; hill < 4; hill++) {
      const x = hill * 16
      shade(brush, x + 1, 9, 14, 3, 0.3)
      oval(brush, '#4E3020', x + 1, 2, 13, 10)
      oval(brush, '#7A4F30', x + 2, 2, 11, 8)
      box(brush, '#A97750', x + 5, 3, 3, 1)
      box(brush, '#94633E', x + 4, 5, 1, 1)
    }
  })
}

/** A brass plate on a stone, to say what everything is: 32 by 20. Somebody adds a word to it. */
export function paintPlate(hasLight: boolean) {
  return picture(32, 22, (brush) => {
    shade(brush, 0, 18, 32, 4, 0.3)
    outlined(brush, '#BDB3AF', 4, 9, 24, 12)
    box(brush, '#D6CFC9', 5, 10, 22, 3)
    outlined(brush, '#E9B13F', 0, 0, 32, 12)
    box(brush, '#FFE08A', 1, 1, 30, 1)
    box(brush, '#8A661A', 4, 4, 13, 1)
    box(brush, '#8A661A', 4, 6, 9, 1)
    box(brush, '#8A661A', 4, 8, 11, 1)
    if (hasLight)
      box(brush, '#FFFDF4', 19, 6, 9, 1)
    box(brush, '#C1902E', 1, 10, 30, 1)
  })
}

/** Leeks, onions and carrots, a row of each, 84 by 34. The earth is painted on the ground. */
export function paintVegetables() {
  return picture(84, 36, (brush) => {
    vegetables(brush, 2, 0, 80, 'leek')
    vegetables(brush, 2, 14, 80, 'onion')
    vegetables(brush, 2, 25, 80, 'carrot')
  })
}

/** Something small and green in the grass that only comes on after dark: 7 by 7, brighter and then dimmer. */
export function paintGlowWorm(frame: number) {
  return picture(7, 7, (brush) => {
    box(brush, `rgba(198, 255, 130, ${frame === 0 ? 0.28 : 0.14})`, 1, 1, 5, 5)
    box(brush, `rgba(214, 255, 150, ${frame === 0 ? 0.45 : 0.2})`, 2, 2, 3, 3)
    box(brush, frame === 0 ? '#F2FFC4' : '#C8F08A', 3, 3, 1, 1)
  })
}
