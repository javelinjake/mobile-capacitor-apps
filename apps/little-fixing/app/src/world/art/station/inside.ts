import type { Brush } from '../paint'
import { paintPlate, paintSteam, paintTeapot } from '../kit/cookery'
import { paintUrn } from '../kit/counters'
import { paintChair, paintRoundTable } from '../kit/furniture'
import { writeMiddle } from '../kit/letters'
import { paintTicketMachine } from '../kit/machines'
import { line, oval } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade } from '../paint'

/** What is in the ticket hall and the buffet, besides the model railway. */

/** The ticket machine with somebody's apology taped to it, or working, with a ticket coming out a bit at a time. */
export function paintTickets(look: string) {
  const isWorking = look !== 'broken'
  return picture(22, 44, (brush) => {
    brush.drawImage(paintTicketMachine({ isWorking }), 0, 2)
    if (!isWorking) {
      box(brush, 'rgba(32, 18, 58, 0.3)', 4, 9, 15, 13)
      box(brush, CREAM, 3, 7, 16, 13)
      box(brush, '#E7DCCB', 3, 19, 16, 1)
      writeMiddle(brush, 'No', 3, 9, 16, '#B23F3A')
      box(brush, '#8A6B4A', 6, 16, 10, 1)
      box(brush, 'rgba(255, 224, 138, 0.9)', 8, 5, 6, 3)
      return
    }
    const out = Number(look)
    box(brush, '#5BE0A0', 6, 10, 10, 3)
    box(brush, '#C8FFE4', 6 + out * 2, 10, 2, 3)
    outlined(brush, '#FFE08A', 6, 34, 10, 4 + out * 2)
    box(brush, CORAL, 8, 35 + out, 6, 1)
  })
}

/** The departures, 47 by 31: a line of chalk, or two rows of times. */
export function paintDepartures(hasTrains: boolean) {
  return picture(47, 31, (brush) => {
    outlined(brush, '#33456E', 0, 0, 47, 31)
    box(brush, '#4F6FA8', 1, 1, 45, 1)
    box(brush, '#263557', 2, 10, 43, 19)
    writeMiddle(brush, 'Departures', 0, 3, 47, '#FFF3DC')
    if (!hasTrains) {
      writeMiddle(brush, 'Not today', 0, 17, 47, '#D3D0DE')
      return
    }
    for (const [row, time] of ['In 2:00', 'Out 4:00'].entries())
      writeMiddle(brush, time, 0, 13 + row * 8, 47, '#FFD98A')
  })
}

/** Lost property, 20 by 34: a shelf with an umbrella, a trombone and a hat that has been waiting. */
export function paintLostProperty(isLooking: boolean) {
  return picture(20, 36, (brush) => {
    shade(brush, 0, 32, 20, 4)
    outlined(brush, '#7A4A33', 0, 16, 20, 18)
    box(brush, '#9C6242', 1, 17, 18, 2)
    box(brush, '#4B2F2A', 2, 21, 16, 11)
    // The trombone fills its shelf.
    line(brush, '#E9B13F', 4, 29, 14, 24, 1)
    line(brush, '#C1902E', 4, 31, 14, 26, 1)
    box(brush, '#FFE08A', 13, 22, 3, 6)
    // The umbrella leans on the end.
    line(brush, '#33456E', 17, 6, 15, 17, 2)
    box(brush, PLUM, 16, 3, 3, 2)
    const y = isLooking ? 8 : 10
    oval(brush, PLUM, 1, y + 3, 13, 5)
    oval(brush, '#5A5280', 2, y + 4, 11, 3)
    outlined(brush, '#5A5280', 3, y - 2, 9, 8)
    box(brush, CORAL, 4, y + 3, 7, 2)
    if (isLooking) {
      for (const eye of [5, 8]) {
        box(brush, CREAM, eye, y + 6, 2, 2)
        box(brush, PLUM, eye, y + 6, 1, 1)
      }
    }
  })
}

/** The tea bar, 84 by 46, with an urn at one end. Somebody can stand behind the middle of it. `isOpen` puts the cake out. */
export function paintTeaBar(look: string) {
  const isOpen = look !== 'shut'
  return picture(84, 48, (brush) => {
    shade(brush, 0, 44, 84, 4)
    outlined(brush, '#2B9C8F', 0, 28, 84, 18)
    box(brush, '#1E7470', 1, 41, 82, 4)
    for (let panel = 4; panel < 80; panel += 13) {
      box(brush, '#1E7470', panel, 34, 11, 1)
      box(brush, '#48BDAA', panel, 35, 11, 6)
      box(brush, '#2B9C8F', panel + 1, 36, 10, 5)
    }
    outlined(brush, '#D6995E', 0, 24, 84, 8)
    box(brush, '#E9B479', 1, 25, 82, 2)
    brush.drawImage(paintUrn(), 66, 0)
    if (!isOpen) {
      // A cloth over whatever was left out.
      outlined(brush, CREAM, 4, 17, 24, 11)
      box(brush, '#D8C9AC', 5, 24, 22, 3)
      return
    }
    brush.drawImage(paintTeapot({ cosy: 'yellow' }), 3, 15)
    brush.drawImage(paintPlate('cake'), 19, 18)
    brush.drawImage(paintSteam(Number(look)), 53, 6)
    outlined(brush, CREAM, 53, 19, 8, 7)
    box(brush, '#8A5A3C', 54, 20, 6, 1)
  })
}

/** A round table, 48 by 40: the chairs up on it, as somebody left them, or a cloth and tea for two. */
export function paintTeaTable(isOpen: boolean) {
  return picture(48, 44, (brush) => {
    if (isOpen) {
      brush.drawImage(paintChair({ facing: 'right', seat: 'coral' }), 0, 16)
      brush.drawImage(paintChair({ facing: 'left', seat: 'coral' }), 36, 16)
    }
    brush.drawImage(paintRoundTable(), 10, 15)
    if (!isOpen) {
      upturned(brush, 9, 0)
      upturned(brush, 25, 2)
      return
    }
    cloth(brush)
    brush.drawImage(paintPlate('bun'), 14, 15)
    outlined(brush, CREAM, 28, 15, 7, 6)
    box(brush, '#8A5A3C', 29, 16, 5, 1)
  })
}

function upturned(brush: Brush, x: number, y: number) {
  brush.save()
  brush.translate(x, y + 25)
  brush.scale(1, -1)
  brush.drawImage(paintChair({ facing: 'down' }), 0, 0, 14, 23, 0, 0, 14, 23)
  brush.restore()
}

/** Red and white checks to the edge of the table and a bit over. */
function cloth(brush: Brush) {
  oval(brush, PLUM, 10, 15, 28, 18)
  oval(brush, CREAM, 11, 16, 26, 16)
  for (let row = 0; row < 4; row++) {
    for (let across = 0; across < 6; across++) {
      if ((row + across) % 2 === 0)
        box(brush, '#F09A8A', 13 + across * 4, 17 + row * 4, 3, 3)
    }
  }
}

/** Flags on a string for the first day anybody came, `width` across. */
export function paintFlags(width: number) {
  return picture(width, 16, (brush) => {
    const drop = (x: number) => Math.round(6 * 4 * ((x % 64) / 64) * (1 - (x % 64) / 64))
    for (let x = 0; x < width; x++)
      box(brush, PLUM, x, drop(x), 1, 1)
    for (let flag = 0; flag * 9 + 8 < width; flag++) {
      const x = flag * 9 + 2
      const y = drop(x + 3) + 1
      const colour = [CORAL, '#FFE08A', '#2B9C8F', CREAM, '#4F8FCB'][flag % 5]!
      for (let row = 0; row < 6; row++)
        box(brush, colour, x + Math.floor(row / 2), y + row, 6 - Math.floor(row / 2) * 2, 1)
    }
  })
}
