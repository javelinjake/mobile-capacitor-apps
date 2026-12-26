import type { Brush } from '../paint'
import { areStarsOut } from '../kit/months'
import { line, oval } from '../kit/shapes'
import { box, CORAL, CREAM, picture, PLUM, scatter, YELLOW } from '../paint'
import { cloud, sky } from '../scenes/sky'
import { LAP, STREET, TRAM_PICTURE } from './layout'

/** What is a long way off, so it hardly moves: the sky, the hill with the observatory, the lighthouse and the pier. */

const { width: WIDE, height: HIGH } = TRAM_PICTURE
/** Down to a little under the houses' feet. */
export const FAR = { height: 72, feet: STREET.feet - 2 }
const SEA = FAR.height - 26

/** Everything behind everything. */
export function paintSky() {
  return picture(WIDE, HIGH, (brush) => {
    sky(brush, ['#A9DCF3', '#B6E2F5', '#C3E8F7', '#D3EEF8', '#E4F4F8'], WIDE, 96)
    for (const [x, y, long] of [[60, 34, 44], [196, 22, 60], [330, 52, 36], [410, 28, 52], [560, 44, 48]] as const)
      cloud(brush, x, y, long, 'rgba(255, 255, 255, 0.75)')
  })
}

export const SKY_DEEP = 100
/** The same sky once it is properly dark. With cloud all over it there is nothing in it. */
export function paintNightSky() {
  return picture(WIDE, SKY_DEEP, (brush) => {
    sky(brush, ['#0E1244', '#131952', '#1A225F', '#232C6B'], WIDE, 100)
    if (!areStarsOut())
      return
    for (let star = 0; star < 90; star++)
      box(brush, star % 4 === 0 ? '#FFFFFF' : '#8E93D8', Math.floor(scatter(star, 1, 77) * WIDE), Math.floor(scatter(star, 2, 77) * 84), 1, 1)
    oval(brush, '#FFF3D0', 402, 22, 13, 13)
    oval(brush, '#131952', 398, 20, 13, 12)
  })
}

export function paintHills() {
  return picture(LAP.hills, FAR.height, (brush) => {
    box(brush, '#3FA3C4', 0, SEA, LAP.hills, 26)
    box(brush, '#8CD3E4', 0, SEA, LAP.hills, 1)
    for (let glint = 0; glint < 60; glint++)
      box(brush, glint % 3 ? '#7CC6DB' : '#D8F3F8', Math.floor(scatter(glint, 1, 78) * 470), SEA + 3 + Math.floor(scatter(glint, 2, 78) * 20), 4 + glint % 5, 1)
    hill(brush, 20, 210, 34, '#6FB58F', '#5FA580')
    hill(brush, 96, 96, 44, '#79C267', '#5FA952')
    observatory(brush, 134, SEA - 44)
    lighthouse(brush, 286, SEA)
    pier(brush, 356)
    for (const [x, colour] of [[250, CORAL], [330, YELLOW]] as const)
      boat(brush, x, SEA + 6, colour)
  })
}

/** Half a circle of grass, `up` high. */
function hill(brush: Brush, x: number, wide: number, up: number, face: string, dark: string) {
  for (let along = 0; along < wide; along++) {
    const rise = Math.round(up * Math.sin(Math.PI * (along + 0.5) / wide) ** 0.8)
    box(brush, face, x + along, SEA - rise, 1, rise + 4)
    box(brush, dark, x + along, SEA - Math.round(rise * 0.4), 1, Math.round(rise * 0.4) + 4)
  }
}

function observatory(brush: Brush, x: number, y: number) {
  box(brush, PLUM, x, y - 1, 20, 11)
  box(brush, '#D6CFC9', x + 1, y, 18, 9)
  box(brush, '#BDB3AF', x + 13, y, 6, 9)
  oval(brush, PLUM, x + 1, y - 9, 18, 16)
  oval(brush, '#7F95CC', x + 2, y - 8, 16, 14)
  box(brush, PLUM, x + 1, y, 18, 1)
  box(brush, '#D6CFC9', x + 1, y + 1, 18, 6)
  box(brush, PLUM, x + 9, y - 8, 2, 8)
}

/** Out on its rock, 34 tall. */
function lighthouse(brush: Brush, x: number, feet: number) {
  oval(brush, '#6E6480', x - 8, feet - 4, 28, 10)
  for (let row = 0; row < 26; row++) {
    const half = 3 + Math.floor(row / 9)
    box(brush, PLUM, x + 5 - half, feet - 27 + row, half * 2 + 2, 1)
    box(brush, Math.floor(row / 6) % 2 === 0 ? CORAL : CREAM, x + 6 - half, feet - 27 + row, half * 2, 1)
  }
  box(brush, PLUM, x, feet - 29, 12, 2)
  box(brush, PLUM, x + 2, feet - 36, 8, 7)
  box(brush, '#8CC6D6', x + 3, feet - 34, 6, 5)
  box(brush, CORAL, x + 3, feet - 37, 6, 2)
}
/** The middle of the lamp of it. */
const LANTERN = { x: 292, y: SEA - 32 }

function pier(brush: Brush, x: number) {
  box(brush, '#8A5A3C', x, SEA - 2, 96, 3)
  for (let leg = 4; leg < 96; leg += 12)
    box(brush, '#6E4530', x + leg, SEA, 2, 9)
  oval(brush, '#C86FA8', x + 8, SEA - 14, 24, 14)
  box(brush, CREAM, x + 10, SEA - 7, 20, 5)
  // The big wheel.
  for (let spoke = 0; spoke < 8; spoke++) {
    const [across, down] = [Math.cos(spoke * Math.PI / 4), Math.sin(spoke * Math.PI / 4)]
    line(brush, '#8B83B0', x + 62, SEA - 20, Math.round(x + 62 + across * 15), Math.round(SEA - 20 + down * 15))
    box(brush, [CORAL, YELLOW, '#48BDAA', CREAM][spoke % 4]!, Math.round(x + 61 + across * 16), Math.round(SEA - 21 + down * 16), 3, 3)
  }
  line(brush, '#5A5280', x + 62, SEA - 20, x + 54, SEA - 2, 2)
  line(brush, '#5A5280', x + 62, SEA - 20, x + 70, SEA - 2, 2)
}

function boat(brush: Brush, x: number, y: number, colour: string) {
  box(brush, PLUM, x, y, 14, 4)
  box(brush, colour, x + 1, y, 12, 3)
  box(brush, CREAM, x + 4, y - 4, 5, 4)
  box(brush, PLUM, x + 10, y - 8, 1, 8)
}

/** Lamps a long way off: the boats, the pier, the dome, and the lighthouse once you have mended it. */
export function paintHillsLit(isLighthouseLit: boolean) {
  return picture(LAP.hills, FAR.height, (brush) => {
    if (isLighthouseLit) {
      for (const [size, strength] of [[34, 0.16], [22, 0.24], [12, 0.5]] as const)
        oval(brush, `rgba(255, 243, 208, ${strength})`, LANTERN.x - size / 2, LANTERN.y - size / 2, size, size)
      box(brush, '#FFFFFF', LANTERN.x - 3, LANTERN.y - 2, 6, 5)
    }
    box(brush, '#FFD98A', 143, SEA - 52, 2, 6)
    for (const x of [255, 335]) {
      box(brush, '#FFE9A8', x, SEA + 3, 3, 2)
      box(brush, 'rgba(255, 233, 168, 0.5)', x, SEA + 12, 2, 5)
    }
    for (let bulb = 0; bulb < 16; bulb++) {
      const turn = bulb * Math.PI / 8
      box(brush, bulb % 2 ? '#FFE08A' : '#FF9A86', Math.round(418 + Math.cos(turn) * 16), Math.round(SEA - 20 + Math.sin(turn) * 16), 2, 2)
    }
    for (let bulb = 0; bulb < 16; bulb++)
      box(brush, '#FFE08A', 357 + bulb * 6, SEA - 4, 2, 1)
  })
}

/** Wings up, and wings down. 17 by 12. */
export function paintGull(isUp: boolean) {
  return picture(17, 12, (brush) => {
    box(brush, PLUM, 2, 5, 13, 4)
    box(brush, '#FFFFFF', 3, 5, 11, 3)
    box(brush, PLUM, 1, 4, 4, 4)
    box(brush, '#FFFFFF', 2, 4, 3, 3)
    box(brush, PLUM, 3, 5, 1, 1)
    box(brush, YELLOW, 0, 6, 2, 1)
    box(brush, PLUM, 14, 5, 3, 2)
    for (let feather = 0; feather < 5; feather++) {
      const y = isUp ? 4 - feather : 7 + feather
      box(brush, feather === 4 ? PLUM : '#D3DCE8', 7 + feather, Math.min(11, y), 3, 1)
      box(brush, PLUM, 7 + feather, Math.min(11, isUp ? y - 1 : y + 1), 3, 1)
    }
  })
}
