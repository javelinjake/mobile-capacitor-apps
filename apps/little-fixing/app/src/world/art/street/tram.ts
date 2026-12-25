import type { Brush } from '../paint'
import { wordsWide, write } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'

/** Len's tram, the one on the ticket: cream over green, with the driver's end at the left and nothing in the doorway. */

export const TRAM = { width: 144, height: 70 }

const NAVY = '#33456E'

interface Paint { roof: string, roofLight: string, cream: string, creamLight: string, creamDark: string, stripe: string, green: string, greenLight: string, greenDark: string, glass: string, shine: string, inside: string, metal: string, hub: string }

const CLEAN: Paint = { roof: '#D9CCB4', roofLight: '#FFF3DC', cream: '#FFF0D2', creamLight: '#FFFBEF', creamDark: '#E2CFAA', stripe: YELLOW, green: '#2B8C6E', greenLight: '#4DB592', greenDark: '#1E6653', glass: '#8CC6D6', shine: '#D8F3F8', inside: '#5B3F52', metal: '#4F6FA8', hub: '#A9A2BC' }
/** Twenty-two years in the weather. */
const DUSTY: Paint = { roof: '#9A917F', roofLight: '#ADA48F', cream: '#BDB096', creamLight: '#C8BCA3', creamDark: '#A3967E', stripe: '#A98A4C', green: '#5F7A66', greenLight: '#748C78', greenDark: '#4B6152', glass: '#5F7480', shine: '#7C8D94', inside: '#3E3350', metal: '#4B5268', hub: '#7D748C' }

/** Along the side: the way in, then five windows. */
const DOORWAY = { x: 7, y: 20, width: 21, height: 35 }
const WINDOWS = [33, 54, 75, 96, 117]
const WINDOW = { y: 21, width: 18, height: 17 }

/** `cracked` is every bit as polished as `mended`, and has the stump of a lever. */
export function paintTram(look: 'broken' | 'mended' | 'cracked') {
  const isBroken = look === 'broken'
  const paint = isBroken ? DUSTY : CLEAN
  return picture(TRAM.width, TRAM.height, (brush) => {
    shade(brush, 2, 64, 140, 5, 0.34)
    arm(brush, isBroken, paint)
    body(brush, paint)
    underneath(brush, paint)
    for (const x of WINDOWS)
      pane(brush, x, paint, isBroken)
    driversEnd(brush, look, paint)
    destination(brush, isBroken)
    write(brush, 'No. 1', 114, 47, isBroken ? '#8F9C8C' : '#FFF0D2')
    if (isBroken) {
      leftOut(brush)
    }
    else {
      gullInside(brush, WINDOW.y + 5)
      polished(brush)
    }
  })
}

/** Somebody always gets on without paying, and always has the same window. */
const FARE_DODGER = WINDOWS[3]! + 4

function gullInside(brush: Brush, y: number) {
  box(brush, '#FFFFFF', FARE_DODGER + 3, y, 5, 5)
  box(brush, '#FFFFFF', FARE_DODGER + 2, y + 4, 7, 5)
  box(brush, '#A9B4C2', FARE_DODGER + 6, y + 6, 4, 2)
  box(brush, PLUM, FARE_DODGER + 4, y + 1, 1, 1)
  box(brush, YELLOW, FARE_DODGER, y + 2, 3, 1)
}

/** What reaches up for the wire. It has been lying down. */
function arm(brush: Brush, isDown: boolean, { metal }: Paint) {
  if (isDown) {
    outlined(brush, metal, 58, 7, 40, 4)
    return
  }
  line(brush, PLUM, 72, 9, 82, 4, 3)
  line(brush, PLUM, 82, 4, 76, 1, 3)
  line(brush, metal, 73, 10, 83, 5)
  outlined(brush, metal, 60, 0, 34, 4)
}

function body(brush: Brush, paint: Paint) {
  outlined(brush, paint.roof, 5, 9, TRAM.width - 10, 9)
  box(brush, paint.roofLight, 7, 10, TRAM.width - 14, 2)
  outlined(brush, paint.cream, 0, 16, TRAM.width, 42)
  box(brush, paint.creamLight, 2, 17, TRAM.width - 4, 1)
  box(brush, paint.creamDark, TRAM.width - 3, 17, 2, 22)
  box(brush, paint.stripe, 1, 40, TRAM.width - 2, 2)
  box(brush, paint.green, 1, 42, TRAM.width - 2, 15)
  box(brush, paint.greenLight, 1, 43, TRAM.width - 2, 1)
  box(brush, paint.greenDark, 1, 54, TRAM.width - 2, 3)
  // The lamp at the back.
  outlined(brush, paint.creamLight, TRAM.width - 9, 44, 7, 7)
  box(brush, paint.stripe, TRAM.width - 7, 46, 3, 3)
}

function underneath(brush: Brush, paint: Paint) {
  outlined(brush, NAVY, 10, 57, TRAM.width - 20, 6)
  for (const x of [31, 48, 92, 109]) {
    roundThing(brush, '#453B58', x, 55, 13, 13)
    roundThing(brush, paint.hub, x + 3, 58, 7, 7)
  }
}

function pane(brush: Brush, x: number, paint: Paint, isBroken: boolean) {
  const { y, width, height } = WINDOW
  outlined(brush, NAVY, x, y, width, height)
  box(brush, paint.glass, x + 2, y + 2, width - 4, height - 4)
  // The back of a seat, and the sky.
  box(brush, paint.inside, x + 3, y + 10, width - 6, 5)
  box(brush, isBroken ? '#7A5A5E' : CORAL, x + 4, y + 9, width - 8, 5)
  for (let row = 0; row < 7; row++)
    box(brush, paint.shine, x + 8 - Math.floor(row / 2), y + 2 + row, 4, 1)
}

/** An open doorway with a step, a clean seat, a brass stand, and the lever or the stump of it. */
function driversEnd(brush: Brush, look: 'broken' | 'mended' | 'cracked', paint: Paint) {
  const isBroken = look === 'broken'
  const { x, y, width, height } = DOORWAY
  outlined(brush, paint.greenDark, x, y, width, height)
  box(brush, paint.inside, x + 2, y + 2, width - 4, height - 3)
  box(brush, isBroken ? '#4B3D5E' : '#7E5A66', x + 2, y + 2, width - 4, 14)
  // The seat, and the cloth somebody still puts on it.
  outlined(brush, '#7A4A33', x + 11, y + 21, 7, 12)
  box(brush, '#FFFFFF', x + 11, y + 18, 7, 5)
  box(brush, '#D3EEF6', x + 11, y + 22, 7, 1)
  // The stand.
  outlined(brush, isBroken ? '#8A7440' : '#D9A02E', x + 3, y + 18, 8, 15)
  box(brush, isBroken ? '#A08A54' : '#FFE08A', x + 4, y + 19, 6, 1)
  if (look !== 'mended') {
    // Snapped off short, and jagged.
    outlined(brush, '#C9CED8', x + 5, y + 14, 4, 5)
    box(brush, PLUM, x + 5, y + 14, 1, 1)
    box(brush, PLUM, x + 7, y + 14, 1, 2)
  }
  else {
    line(brush, PLUM, x + 6, y + 18, x + 11, y + 8, 3)
    line(brush, '#E6EAF2', x + 7, y + 18, x + 12, y + 9)
    roundThing(brush, YELLOW, x + 8, y + 3, 8, 8)
    box(brush, '#FFF3C4', x + 10, y + 5, 2, 2)
  }
  // The step, on the left.
  outlined(brush, isBroken ? '#7D748C' : '#C9CED8', x - 1, y + height + 4, width + 2, 4)
}

function destination(brush: Brush, isBroken: boolean) {
  const words = isBroken ? 'Sorry' : 'Harbour'
  const width = wordsWide(words) + 10
  const x = 84 - Math.floor(width / 2)
  outlined(brush, '#2A1F3D', x, 9, width, 9)
  write(brush, words, x + 5, 11, isBroken ? '#A08A54' : '#FFE08A')
}

/** Moss, leaves, a wiped patch to look in through, and a nest. */
function leftOut(brush: Brush) {
  for (let speck = 0; speck < 46; speck++) {
    const x = 2 + Math.floor(scatter(speck, 1, 411) * 138)
    const y = 18 + Math.floor(scatter(speck, 2, 411) * 38)
    box(brush, 'rgba(90, 74, 60, 0.3)', x, y, 2 + speck % 3, 1)
  }
  for (const [x, y, wide] of [[6, 58, 9], [18, 58, 8], [30, 9, 12], [47, 9, 6], [12, 9, 10], [2, 53, 5], [70, 54, 9], [134, 52, 7]] as const) {
    box(brush, '#4F7A3F', x, y, wide, 3)
    box(brush, '#7FB26B', x + 1, y, wide - 3, 1)
  }
  // Somebody has rubbed one window with a sleeve.
  oval(brush, '#9CC3CE', WINDOWS[2]! + 4, WINDOW.y + 3, 10, 8)
  for (const [x, y, colour] of [[36, 8, '#C4603C'], [105, 8, '#D99A1E'], [64, 39, '#C4603C'], [128, 39, '#D99A1E']] as const)
    box(brush, colour, x, y, 3, 2)
  // The nest, at the back, with three eggs in it.
  oval(brush, PLUM, 112, 2, 18, 8)
  oval(brush, '#A98A66', 113, 3, 16, 6)
  line(brush, '#7A5A3C', 115, 6, 126, 5)
  for (const egg of [114, 119, 124]) {
    box(brush, PLUM, egg, 0, 4, 4)
    box(brush, '#D3EEF6', egg + 1, 0, 2, 1)
    box(brush, '#D3EEF6', egg, 1, 4, 3)
    box(brush, '#8FB4C4', egg + 2, 2, 1, 1)
  }
  // Weeds, up through the wheels.
  for (const [x, tall] of [[27, 7], [29, 5], [66, 9], [69, 6], [87, 5], [126, 8], [128, 5]] as const) {
    box(brush, '#4F7A3F', x, 68 - tall, 1, tall)
    box(brush, '#7FB26B', x + 1, 69 - tall, 1, tall - 3)
  }
}

/** The bell. */
function polished(brush: Brush) {
  outlined(brush, '#F2C14E', 9, 11, 9, 6)
  box(brush, '#FFF3C4', 11, 12, 2, 2)
  box(brush, PLUM, 12, 9, 3, 2)
}

/** All its windows, its name and its lamp, after dark, and the light it throws on the wet road. */
export function paintTramLit() {
  return picture(TRAM.width, TRAM.height + 8, (brush) => {
    for (const x of WINDOWS) {
      box(brush, '#FFD98A', x + 2, WINDOW.y + 2, WINDOW.width - 4, 7)
      box(brush, '#FFF3C4', x + 2, WINDOW.y + 2, 6, 4)
      box(brush, '#E98A5E', x + 4, WINDOW.y + 9, WINDOW.width - 8, 5)
    }
    gullInside(brush, WINDOW.y + 5)
    box(brush, 'rgba(255, 217, 138, 0.5)', DOORWAY.x + 2, DOORWAY.y + 2, DOORWAY.width - 4, 30)
    write(brush, 'Harbour', 84 - Math.floor((wordsWide('Harbour') + 10) / 2) + 5, 11, '#FFF3C4')
    box(brush, '#FFF3C4', TRAM.width - 8, 45, 5, 5)
    for (const [index, x] of WINDOWS.entries()) {
      for (let row = 0; row < 7; row += 2)
        box(brush, `rgba(255, 226, 150, ${0.34 - row * 0.04})`, x + 1 + (row + index) % 3, 70 + row, 14 - row, 1)
    }
  })
}
