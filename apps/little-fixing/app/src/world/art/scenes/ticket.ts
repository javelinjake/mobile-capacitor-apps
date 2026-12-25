import type { Brush } from '../paint'
import { paintCat } from '../bits'
import { write } from '../kit/letters'
import { box, courses, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { paintPerson, paintPlayer } from '../people'
import { cloud, sea, sky, sun, sunOnWater } from './sky'

/** The first evening the tram runs: Len holds out a ticket, and Bex, Wren and the cat wait to see what you do. */

const SUNSET = ['#F27D54', '#FB9F58', '#FFBB6B', '#FFCD87']
const WATER = { water: '#3F9398', streak: '#6FAFA8', shine: '#D8DBC0' }
const NAVY = '#333E56'
const TRAM = { cream: '#FFDBAB', light: '#FFE6C6', shade: '#D9CCB4', green: '#2B7E62', pale: '#48AA84', dark: '#1E614C', glass: '#9FBEB2', shine: '#D3D6BF' }

/** The whole scene is this tall, from the top of the sky. A taller picture has more sky, a shorter one less of everything but the people. */
const TALL = 262
/** A short picture starts here: room for the clock and the money above everybody’s hats. */
const HATS = 86
const HORIZON = 72
const PAVING = 98
const KERB = 170
const FEET = 140
const TRAM_WIDE = 158

export function paintTicket(width: number, height: number): HTMLCanvasElement {
  const whole = paintScene(width, Math.max(TALL, height))
  const above = whole.height - TALL
  const from = Math.min(whole.height - height, above + Math.max(HATS, FEET + 2 - height))
  return picture(width, height, brush => brush.drawImage(whole, 0, -from))
}

function paintScene(width: number, height: number) {
  const above = height - TALL
  const middle = Math.round(width / 2)
  return picture(width, height, (brush) => {
    sky(brush, SUNSET, width, above + HORIZON)
    cloud(brush, Math.round(width * 0.1), above + 16, 52)
    cloud(brush, Math.round(width * 0.57), above + 30, 60)
    brush.translate(0, above)
    sun(brush, middle + 52, HORIZON, 15, '#FFDB98')
    sea(brush, width, HORIZON, PAVING - HORIZON, WATER)
    sunOnWater(brush, middle + 52, HORIZON, 12, '#FFCD87')
    fence(brush, width)
    courses(brush, { x: 0, y: PAVING, width, height: KERB - PAVING }, { width: 18, height: 12 }, '#C39869', ['#D9AF7E', '#D9AF7E', '#DDB585', '#D3A877'], 351)
    road(brush, width)
    lamp(brush, middle - 85)
    sign(brush, middle + 46)
    waiting(brush, middle)
    tram(brush, middle - Math.round(TRAM_WIDE / 2))
  })
}

function fence(brush: Brush, width: number) {
  for (let x = 0; x < width; x += 6) {
    box(brush, PLUM, x, 85, 6, 15)
    box(brush, '#FFDFB5', x + 1, 86, 3, 14)
    box(brush, '#C9A772', x + 4, 87, 1, 13)
    box(brush, WATER.water, x, 84, 1, 3)
    box(brush, WATER.water, x + 5, 84, 1, 3)
  }
  for (const y of [90, 96])
    box(brush, '#E3C08F', 0, y, width, 1)
  box(brush, 'rgba(32, 18, 58, 0.2)', 0, 100, width, 2)
}

function road(brush: Brush, width: number) {
  box(brush, TRAM.cream, 0, KERB, width, 4)
  box(brush, '#8A6E5D', 0, KERB + 4, width, TALL - KERB - 4)
  for (let x = 0; x < width; x += 9) {
    for (let y = KERB + 6; y < TALL; y += 8) {
      const roll = scatter(x, y, 352)
      if (roll < 0.42)
        box(brush, roll < 0.2 ? '#997C68' : '#7A6052', x + Math.floor(scatter(x, y, 353) * 7), y + Math.floor(scatter(x, y, 354) * 6), 2, 2)
    }
  }
  for (const y of [226, 238])
    box(brush, '#C9BAA8', 0, y, width, 2)
}

function lamp(brush: Brush, x: number) {
  outlined(brush, NAVY, x + 2, 151, 9, 7)
  outlined(brush, NAVY, x + 4, 125, 5, 27)
  box(brush, '#4D5D80', x + 5, 126, 1, 26)
  outlined(brush, '#FFCF75', x + 1, 115, 11, 12)
  box(brush, '#FFF0CE', x + 3, 118, 3, 4)
  outlined(brush, NAVY, x, 112, 13, 5)
}

function sign(brush: Brush, x: number) {
  outlined(brush, NAVY, x + 19, 118, 4, 28)
  outlined(brush, '#1F3549', x, 104, 42, 17)
  box(brush, TRAM.cream, x + 3, 107, 36, 11)
  brush.drawImage(tallWords('Tram', '#1F3549'), x + 13, 108)
}

/** Our own letters, twice as tall. */
function tallWords(words: string, colour: string) {
  const small = picture(40, 5, brush => write(brush, words, 0, 0, colour))
  return picture(40, 10, brush => brush.drawImage(small, 0, 0, 40, 10))
}

function waiting(brush: Brush, middle: number) {
  const [cat] = paintCat()
  const stand = (figure: HTMLCanvasElement, x: number, feet: number) => {
    shade(brush, x - 7, feet - 2, 15, 3)
    brush.drawImage(figure, x - Math.floor(figure.width / 2), feet - figure.height)
  }
  if (cat)
    stand(cat, middle - 55, FEET)
  stand(paintPerson('Bex').down.stand, middle - 30, FEET - 4)
  stand(paintPerson('Wren').right.stand, middle - 11, FEET)
  stand(paintPlayer().right.stand, middle + 8, FEET)
  stand(paintPerson('Len').left.stand, middle + 32, FEET)
  outlined(brush, YELLOW, middle + 15, FEET - 14, 11, 8)
  box(brush, '#B23F3A', middle + 18, FEET - 12, 5, 1)
  box(brush, '#B23F3A', middle + 18, FEET - 9, 3, 1)
}

function tram(brush: Brush, x: number) {
  shade(brush, x + 4, 232, TRAM_WIDE - 4, 5, 0.34)
  // The arm that reaches up for the wire.
  outlined(brush, NAVY, x + 60, 146, 38, 6)
  outlined(brush, NAVY, x + 77, 151, 5, 8)
  outlined(brush, TRAM.shade, x + 5, 157, TRAM_WIDE - 10, 12)
  box(brush, TRAM.light, x + 6, 158, TRAM_WIDE - 12, 2)
  outlined(brush, TRAM.cream, x, 165, TRAM_WIDE, 55)
  box(brush, YELLOW, x + 1, 193, TRAM_WIDE - 2, 3)
  box(brush, TRAM.green, x + 1, 196, TRAM_WIDE - 2, 18)
  box(brush, TRAM.pale, x + 1, 197, TRAM_WIDE - 2, 2)
  box(brush, TRAM.dark, x + 1, 213, TRAM_WIDE - 2, 6)

  box(brush, PLUM, x + 9, 220, TRAM_WIDE - 18, 7)
  box(brush, NAVY, x + 10, 220, TRAM_WIDE - 20, 6)
  for (const wheel of [24, 51, 99, 126]) {
    outlined(brush, '#3A2E45', x + wheel, 218, 20, 18)
    box(brush, '#8A7488', x + wheel + 6, 223, 8, 7)
  }

  // Len’s end, with the lever you made him.
  box(brush, TRAM.dark, x + 5, 196, 24, 20)
  box(brush, '#13705E', x + 8, 197, 18, 18)
  pane(brush, x + 6, 169, 21, 24)
  box(brush, '#5B3020', x + 14, 184, 7, 7)
  box(brush, '#C9801F', x + 17, 174, 1, 11)
  box(brush, YELLOW, x + 15, 171, 5, 5)
  for (const along of [35, 57, 80, 102, 125])
    pane(brush, x + along, 169, 18, 21)

  brush.drawImage(tallWords('Harbour', TRAM.light), x + 74, 201)
  box(brush, TRAM.light, x + TRAM_WIDE - 12, 197, 8, 9)
  box(brush, '#FFC668', x + TRAM_WIDE - 11, 199, 6, 5)
}

function pane(brush: Brush, x: number, y: number, width: number, height: number) {
  box(brush, NAVY, x, y, width, height)
  box(brush, TRAM.glass, x + 2, y + 1, width - 4, height - 3)
  box(brush, TRAM.shine, x + 2, y + 1, 6, 8)
}
