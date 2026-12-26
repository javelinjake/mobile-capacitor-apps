import { write, writeMiddle } from '../kit/letters'
import { asEvergreen, bedNow } from '../kit/months'
import { bareEarth } from '../kit/nature'
import { hangs, line, roundThing } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, TEAL, YELLOW } from '../paint'
import { paintVisitor } from '../people'

/** What is put down in between, and what somebody has written on it. */

/** Olwen's licence, framed, with a stamp for each year: 34 by 36. */
export function paintLicence() {
  return picture(34, 36, (brush) => {
    shade(brush, 2, 33, 30, 3)
    for (const x of [4, 26])
      outlined(brush, '#7A4A33', x, 8, 4, 27)
    outlined(brush, YELLOW, 0, 0, 34, 27)
    box(brush, '#FFE08A', 1, 1, 32, 1)
    box(brush, PLUM, 2, 2, 30, 23)
    box(brush, '#FFFDF4', 3, 3, 28, 21)
    writeMiddle(brush, 'Pier', 3, 5, 28, '#33456E')
    for (let year = 0; year < 20; year++)
      box(brush, ['#E8604E', '#4F6FD0', '#1FA39A', '#C2406B'][Math.floor(scatter(year, 5, 71) * 4)]!, 5 + (year % 8) * 3, 13 + Math.floor(year / 8) * 4, 2, 2 + year % 2)
  })
}

/** "Try your strength", 18 by 80. Nobody has rung it since. */
export function paintStrength() {
  return picture(20, 80, (brush) => {
    shade(brush, 1, 75, 18, 5)
    outlined(brush, '#33456E', 5, 12, 10, 58)
    for (let mark = 0; mark < 8; mark++)
      box(brush, ['#C2406B', '#C2406B', CORAL, CORAL, YELLOW, YELLOW, TEAL, TEAL][mark]!, 6, 14 + mark * 6, 8, 5)
    box(brush, PLUM, 9, 13, 2, 50)
    box(brush, '#FFFFFF', 8, 52, 4, 3)
    roundThing(brush, YELLOW, 2, 1, 16, 13)
    box(brush, '#FFF3C4', 5, 3, 3, 3)
    box(brush, '#C98622', 11, 6, 4, 4)
    box(brush, PLUM, 8, 0, 4, 2)
    outlined(brush, '#A2683A', 0, 66, 20, 11)
    box(brush, '#E9B479', 1, 67, 18, 1)
    outlined(brush, '#C9CED8', 5, 64, 10, 5)
  })
}

/** A strongman on the beach, with two holes in him: 34 by 44. */
export function paintPhotoBoard() {
  return picture(34, 44, (brush) => {
    shade(brush, 0, 40, 34, 4)
    outlined(brush, '#48BDE0', 0, 0, 34, 41)
    box(brush, '#2E9FC4', 1, 20, 32, 7)
    box(brush, '#F3D9A0', 1, 27, 32, 13)
    box(brush, '#FFFFFF', 1, 26, 32, 1)
    // Over his head, one weight at each end. One of them has a hole in too.
    box(brush, PLUM, 5, 7, 24, 2)
    roundThing(brush, PLUM, 1, 3, 9, 10)
    roundThing(brush, PLUM, 24, 3, 9, 10)
    box(brush, '#8E8AA8', 3, 5, 2, 3)
    roundThing(brush, '#7FC4DE', 26, 5, 5, 6)
    line(brush, '#E6A07A', 8, 9, 11, 21, 3)
    line(brush, '#E6A07A', 24, 9, 21, 21, 3)
    roundThing(brush, '#E6A07A', 12, 10, 10, 11)
    roundThing(brush, '#7FC4DE', 14, 12, 6, 7)
    box(brush, PLUM, 13, 19, 8, 1)
    outlined(brush, '#C2406B', 10, 20, 14, 13)
    for (const stripe of [22, 25, 28])
      box(brush, CREAM, 11, stripe, 12, 1)
    box(brush, '#E6A07A', 12, 33, 4, 6)
    box(brush, '#E6A07A', 18, 33, 4, 6)
  })
}

/** Two deckchairs with their backs to you, 36 by 24. */
export function paintDeckchairs() {
  return picture(38, 25, (brush) => {
    for (const [x, colour] of [[0, CORAL], [20, '#4F8FCB']] as const) {
      shade(brush, x, 21, 18, 4)
      for (const leg of [1, 14])
        outlined(brush, '#C98B56', x + leg, 1, 3, 23)
      outlined(brush, colour, x + 3, 2, 12, 17)
      box(brush, CREAM, x + 6, 3, 2, 15)
      box(brush, CREAM, x + 10, 3, 2, 15)
      box(brush, 'rgba(32, 18, 58, 0.2)', x + 4, 14, 10, 4)
      outlined(brush, '#C98B56', x, 0, 18, 4)
      box(brush, '#E9B479', x + 1, 1, 16, 1)
    }
  })
}

/** A board that has gone, 24 by 10, and a fish looking up at where it was. */
export function paintFishGap(look: string) {
  return picture(26, 12, (brush) => {
    outlined(brush, '#3E2A3A', 0, 0, 26, 12)
    box(brush, '#1F6F92', 1, 2, 24, 9)
    box(brush, '#2F8FB2', 1, 4, 24, 7)
    for (const [x, y] of [[3, 5], [19, 8]] as const)
      box(brush, '#7FD0E4', x, y, 4, 1)
    if (look === 'nobody')
      return
    roundThing(brush, '#F2A24A', 8, 3, 10, 8)
    box(brush, '#FFD08A', 10, 7, 6, 2)
    for (const x of [9, 15]) {
      box(brush, '#FFFFFF', x, look === 'blinking' ? 6 : 5, 2, look === 'blinking' ? 1 : 2)
      if (look !== 'blinking')
        box(brush, PLUM, x + (x === 9 ? 1 : 0), 5, 1, 2)
    }
    box(brush, PLUM, 12, 8, 2, look === 'blinking' ? 2 : 1)
  })
}

/** The bench at the end, side on, so whoever is on it has nothing but sea: 18 by 42. */
export function paintEndBench() {
  return picture(18, 44, (brush) => {
    shade(brush, 0, 34, 18, 10, 0.2)
    outlined(brush, '#33456E', 3, 34, 13, 9)
    box(brush, '#8A5530', 5, 35, 9, 3)
    outlined(brush, '#D69A5E', 6, 6, 11, 32)
    for (const slat of [9, 12])
      box(brush, '#A2683A', slat, 7, 1, 30)
    outlined(brush, '#A2683A', 1, 0, 6, 38)
    box(brush, '#D69A5E', 2, 1, 1, 36)
    box(brush, '#8A5530', 5, 1, 1, 36)
    // A flask, and a note under it.
    box(brush, '#FFFDF4', 10, 25, 6, 5)
    box(brush, '#8E8598', 11, 27, 4, 1)
    outlined(brush, TEAL, 9, 15, 5, 11)
    box(brush, '#FFF3DC', 10, 16, 3, 2)
  })
}

const BULBS = [CORAL, YELLOW, '#48BDAA', '#8FA3E8']
const GLOWS = ['#FFB3A2', '#FFF0B8', '#A8F5E4', '#C9D4FF']
const stringBulbs = (wide: number) => Math.floor(wide / 12) - 1
function bulbOn(bulb: number, wide: number, sag: number) {
  const x = (bulb + 1) * 12 + Math.floor((wide % 12) / 2)
  return { x, y: 2 + hangs(x / wide, sag) }
}

/** Coloured bulbs on a wire from post to post, and pennants between: `sag` is how low it hangs. */
export function paintString(wide: number, sag: number) {
  return picture(wide + 6, sag + 12, (brush) => {
    for (let x = 0; x <= wide; x++)
      box(brush, '#4A4170', 3 + x, 2 + hangs(x / wide, sag), 1, 1)
    for (let bulb = 0; bulb < stringBulbs(wide); bulb++) {
      const { x, y } = bulbOn(bulb, wide, sag)
      box(brush, PLUM, x - 1, y - 1, 5, 6)
      box(brush, BULBS[bulb % 4]!, x, y + 1, 3, 3)
      box(brush, '#FFFFFF', x, y + 1, 1, 1)
    }
  })
}

export function paintStringLit(wide: number, sag: number, frame: number) {
  return picture(wide + 6, sag + 12, (brush) => {
    for (let bulb = 0; bulb < stringBulbs(wide); bulb++) {
      const { x, y } = bulbOn(bulb, wide, sag)
      if ((bulb + frame) % 4 !== 0)
        box(brush, GLOWS[bulb % 4]!, x, y + 1, 3, 3)
    }
  })
}

/** The post a string is tied to, 7 by 60, with a yellow ball on. */
export function paintPost(tall: number) {
  return picture(9, tall, (brush) => {
    shade(brush, 0, tall - 3, 9, 3)
    outlined(brush, '#FFF3DC', 2, 4, 5, tall - 5)
    for (let band = 10; band < tall - 8; band += 12)
      box(brush, TEAL, 3, band, 3, 6)
    roundThing(brush, YELLOW, 1, 0, 7, 7)
  })
}

/** A pedalo like a duck, for two, 40 by 30, and its own wash. Nobody has told it which way Denmark is. Two frames. */
export function paintPedalo(frame: number) {
  return picture(48, 34, (brush) => {
    for (const [index, body] of [2, 3].entries())
      brush.drawImage(paintVisitor(body).right.stand, 0, 0, 14, 16, 14 + index * 10, 4 + index, 14, 16)
    // A neck, a head, and a beak that has been painted on twice.
    outlined(brush, '#FFD23F', 34, 4, 9, 19)
    roundThing(brush, '#FFD23F', 32, 0, 13, 12)
    box(brush, '#FFE88F', 35, 2, 4, 2)
    box(brush, PLUM, 39, 4, 2, 3)
    outlined(brush, '#EE7F3B', 43, 5, 5, 5)
    outlined(brush, '#FFD23F', 4, 17, 40, 12)
    box(brush, '#FFE88F', 5, 18, 38, 2)
    box(brush, '#E0A21E', 5, 25, 38, 3)
    outlined(brush, '#FFD23F', 1, 13, 7, 8)
    outlined(brush, '#FFFDF4', 18, 19, 9, 8)
    write(brush, '6', 21, 21, PLUM)
    box(brush, '#D8F3F8', 1 + frame * 2, 28, 42, 1)
    box(brush, '#8CC6E2', 4, 30, 34 - frame * 6, 1)
    box(brush, '#D8F3F8', frame * 3, 32, 14, 1)
  })
}

/** Half a barrel of flowers, 22 by 26. */
export function paintTub() {
  return picture(22, 27, (brush) => {
    shade(brush, 1, 23, 20, 4)
    outlined(brush, '#A2683A', 2, 13, 18, 12)
    for (const stave of [6, 10, 14])
      box(brush, '#7A4A33', stave, 14, 1, 10)
    box(brush, '#33456E', 3, 17, 16, 2)
    const petals = bedNow([CORAL, YELLOW, '#F093B4', CREAM, '#F093B4', CORAL])
    if (!petals)
      return bareEarth(brush, 2, 10, 18)
    for (const [x, y, wide] of [[1, 7, 10], [10, 6, 11], [5, 4, 11]] as const)
      asEvergreen(() => roundThing(brush, '#48B06E', x, y, wide, 9))
    for (const [index, [x, y]] of ([[3, 7], [8, 3], [13, 5], [17, 9], [7, 10], [12, 10]] as const).entries()) {
      const colour = petals[index % petals.length]!
      box(brush, colour, x, y + 1, 3, 1)
      box(brush, colour, x + 1, y, 1, 3)
    }
  })
}

/** Where Olwen sits: a stool, a flask, and the end of a very long roll of tickets. 18 by 26. */
export function paintStool() {
  return picture(20, 26, (brush) => {
    shade(brush, 1, 22, 18, 4)
    for (const x of [3, 14])
      outlined(brush, '#7A4A33', x, 13, 3, 11)
    box(brush, PLUM, 5, 18, 10, 2)
    outlined(brush, CORAL, 1, 9, 18, 6)
    box(brush, '#F78E7C', 2, 10, 16, 1)
    outlined(brush, TEAL, 3, 0, 5, 11)
    box(brush, CREAM, 4, 1, 3, 2)
    // The roll, and as much of it as has got away.
    box(brush, PLUM, 10, 10, 4, 14)
    box(brush, '#FFE08A', 11, 10, 2, 13)
    for (const tear of [13, 16, 19])
      box(brush, '#C98622', 11, tear, 2, 1)
    roundThing(brush, '#FFE08A', 9, 2, 9, 9)
    roundThing(brush, '#C98622', 12, 5, 3, 3)
  })
}
