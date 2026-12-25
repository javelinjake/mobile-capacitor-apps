import type { Brush } from '../paint'
import { paintKettle, paintUnits } from '../kit/cookery'
import { paintBell, paintCounter, paintPapers, paintTill } from '../kit/counters'
import { mug } from '../kit/cupboards'
import { FLOORS } from '../kit/floors'
import { paintDesk } from '../kit/furniture'
import { hangingLampLit, paintHangingLamp, wallLamp, wallLampLit } from '../kit/lamps'
import { writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell } from '../kit/rooms'
import { line, oval, roundThing } from '../kit/shapes'
import { pigeonholes } from '../kit/shelves'
import { paintParcelPacked } from '../kit/small-things'
import { clock, wallSign } from '../kit/wall-things'
import { mat, rug, wayOut } from '../kit/ways'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** The post office, 12 by 9: Pat's counter, every parcel in the village in one pile, and the kettle in the back. */
const SHAPE = { across: 12, down: 9, tall: 58, front: 12 }
export const POST_OFFICE_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = POST_OFFICE_PICTURE

const HOLES = { x: 70, y: -55 }
/** Where the lamp hangs, over the counter, and the one on the wall over the kettle. */
export const POST_LAMP = { x: 88, y: -58, drop: 14 }
const KETTLE_LAMP = { x: 181, y: -57 }

export function paintPostOffice() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.butter, foot: FEET.winePanels, floor: FLOORS.blueLino })
    brush.translate(left, top)
    wallSign(brush, 'Parcels', 3, -55, 40, { tone: 'wine' })
    clock(brush, 47, -54, { hours: 4, minutes: 50, size: 19, rim: 'wine' })
    pigeonholes(brush, HOLES.x, HOLES.y, { across: 7, down: 4, salt: 6 })
    cupShelf(brush)
    wallLamp(brush, KETTLE_LAMP.x, KETTLE_LAMP.y, { tone: 'yellow' })
    worn(brush)
    rug(brush, 142, 46, 46, 26, { tone: 'green' })
    waitHere(brush, 58, 78)
    mat(brush, 76, 131, { tone: 'blue' })
    wayOut(brush, 78, 144, { door: 'blue' })
  })
}

/** One little shelf for one very big cup. */
function cupShelf(brush: Brush) {
  shade(brush, 160, -30, 19, 2, 0.2)
  outlined(brush, '#A2683A', 159, -35, 21, 5)
  box(brush, '#D6995E', 160, -34, 19, 1)
}

/** Where everybody has stood, from the door to the scales, since there was lino. */
function worn(brush: Brush) {
  for (const [x, y, wide, tall] of [[74, 96, 32, 34], [66, 78, 48, 20], [100, 68, 34, 14]] as const)
    oval(brush, 'rgba(255, 255, 255, 0.22)', x, y, wide, tall)
}

/** A line on the floor with words on it. Nobody has ever seen the second queue. */
function waitHere(brush: Brush, x: number, y: number) {
  box(brush, YELLOW, x, y, 76, 9)
  box(brush, '#C98622', x, y + 8, 76, 1)
  writeMiddle(brush, 'Both queues here', x, y + 2, 76, '#5B3426')
}

export function paintPostOfficeLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    hangingLampLit(brush, POST_LAMP.x, POST_LAMP.y, { drop: POST_LAMP.drop })
    wallLampLit(brush, KETTLE_LAMP.x, KETTLE_LAMP.y)
  })
}

export const paintPostLamp = () => paintHangingLamp({ tone: 'wine', drop: POST_LAMP.drop })

/** The pigeonhole with no name on it, 16 by 14, which goes over the last but one along the top. It has been Ida's all the time. */
export function paintIdasPost(isCollected: boolean) {
  return picture(16, 16, (brush) => {
    if (isCollected) {
      box(brush, '#6E4530', 3, 5, 11, 8)
      shade(brush, 3, 5, 11, 2, 0.4)
      outlined(brush, YELLOW, 1, 10, 15, 6)
      writeMiddle(brush, 'Ida', 1, 11, 15, PLUM)
      return
    }
    for (const [index, paper] of [CREAM, '#D3EEF6', CREAM, '#FBC9DB', CREAM, '#F7D9A8'].entries()) {
      const tall = 9 + (index * 5) % 4
      outlined(brush, paper, 1 + index * 2, 14 - tall, 4, tall)
    }
    outlined(brush, CREAM, 2, 0, 12, 5)
    box(brush, CORAL, 10, 2, 2, 1)
  })
}
export const IDAS_HOLE = { x: HOLES.x + 60, feet: HOLES.y + 12 }

/** Pat's counter, 96 wide, without the scale, which has ideas of its own. */
export function paintPatsCounter() {
  return paintCounter({
    wide: 96,
    front: 'wine',
    on: [
      { what: paintTill({ tone: 'navy' }), x: 5 },
      { what: paintPapers(), x: 23, y: 9 },
      { what: paintStamps(), x: 37, y: 10 },
      { what: paintBell(), x: 86, y: 11 },
    ],
  })
}

/** A sponge, a stamp, and the ink pad. */
function paintStamps() {
  return picture(10, 9, (brush) => {
    outlined(brush, '#7A4A33', 1, 0, 5, 5)
    outlined(brush, '#33456E', 0, 4, 10, 5)
    box(brush, '#4F6FA8', 1, 5, 8, 1)
  })
}

export type ScaleLook = 'front' | 'side' | 'back' | 'level' | 'nudged'

/** The parcel scale, 26 by 24, from wherever it has got to. On its new feet it only ever faces you. */
export function paintParcelScale(look: ScaleLook) {
  return picture(26, 24, (brush) => {
    const isLevel = look === 'level' || look === 'nudged'
    const tray = isLevel ? 0 : 2
    outlined(brush, '#C9CED8', look === 'side' ? 5 : 1, tray, look === 'side' ? 16 : 24, 5)
    box(brush, '#EEF2F6', look === 'side' ? 6 : 2, tray + 1, look === 'side' ? 14 : 22, 1)
    box(brush, PLUM, 11, tray + 4, 4, 4)
    const [x, wide] = look === 'side' ? [8, 10] : [3, 20]
    outlined(brush, CORAL, x, tray + 7, wide, 15 - tray + (isLevel ? 0 : 2))
    box(brush, '#F78E7C', x + 1, tray + 8, wide - 2, 1)
    box(brush, '#B23F3A', x + 1, 19, wide - 2, 2)
    if (look === 'back')
      backOfIt(brush)
    else if (look !== 'side')
      dial(brush, tray, look === 'front' ? 3 : look === 'nudged' ? 1 : 0)
    if (isLevel) {
      for (const foot of [3, 9, 15, 20])
        outlined(brush, '#48BDAA', foot, 20, 4, 4)
    }
  })
}

function dial(brush: Brush, down: number, lean: number) {
  roundThing(brush, CREAM, 7, down + 8, 12, 11)
  for (const [x, y] of [[9, 13], [16, 13], [12, 10]] as const)
    box(brush, '#8A5A3C', x, y + down, 1, 1)
  line(brush, CORAL, 13, down + 14, 13 + lean, down + 10 + Math.floor(lean / 2))
  box(brush, PLUM, 12, down + 13, 2, 2)
}

/** Four screws and a label. It is what Pat gets to look at. */
function backOfIt(brush: Brush) {
  for (const x of [5, 19]) {
    for (const y of [11, 18])
      box(brush, '#7E2B30', x, y, 2, 1)
  }
  outlined(brush, '#E9D9B4', 9, 12, 8, 6)
  box(brush, '#8A5A3C', 11, 14, 4, 1)
}

/** Which way each parcel goes when the pile leans, from the bottom up: across, and how big it is. */
const PILE = [
  { wide: 38, tall: 17, lean: 0, paper: '#D2A46C', string: CORAL },
  { wide: 32, tall: 13, lean: 1, paper: '#E2B07A', string: TEAL },
  { wide: 34, tall: 11, lean: 3, paper: '#C99257', string: CREAM },
  { wide: 24, tall: 14, lean: 7, paper: '#E2B07A', string: CORAL },
  { wide: 28, tall: 8, lean: 9, paper: '#9FC3D6', string: CORAL },
  { wide: 18, tall: 12, lean: 14, paper: '#D2A46C', string: '#33456E' },
  { wide: 12, tall: 8, lean: 19, paper: '#F2B53A', string: CREAM },
] as const

/** Every parcel in the village, 50 by 90. Leaning, it has a broom under its elbow. `sway` is how far over the top is this moment. */
export function paintPile({ isStraight, sway = 0 }: { isStraight: boolean, sway?: number }) {
  return picture(50, 90, (brush) => {
    shade(brush, 1, 86, 42, 4)
    let base = 88
    PILE.forEach(({ wide, tall, lean, paper, string }, index) => {
      const across = isStraight ? 0 : lean + Math.round(sway * index / 6)
      parcel(brush, 20 - Math.floor(wide / 2) + across, base - tall, wide, tall, { paper, string })
      base -= tall - 1
    })
    if (!isStraight) {
      line(brush, PLUM, 40, 36, 45, 80, 3)
      line(brush, '#C99A5B', 41, 37, 45, 79)
      outlined(brush, YELLOW, 41, 78, 9, 10)
      box(brush, '#C98622', 43, 82, 1, 5)
      box(brush, '#C98622', 46, 82, 1, 5)
    }
  })
}

function parcel(brush: Brush, x: number, y: number, wide: number, tall: number, { paper, string }: { paper: string, string: string }) {
  outlined(brush, paper, x, y, wide, tall)
  box(brush, 'rgba(255, 255, 255, 0.35)', x + 1, y + 1, wide - 2, 2)
  box(brush, 'rgba(42, 31, 61, 0.22)', x + 1, y + tall - 3, wide - 2, 2)
  box(brush, string, x + Math.floor(wide * 0.3), y + 1, 1, tall - 2)
  if (tall > 9) {
    box(brush, string, x + 1, y + Math.floor(tall * 0.4), wide - 2, 1)
    box(brush, CREAM, x + wide - 11, y + tall - 7, 8, 4)
    box(brush, '#8A5A3C', x + wide - 10, y + tall - 6, 5, 1)
  }
}

/** The flat one the cat has signed for, 24 by 9. */
export function paintFlatParcel() {
  return picture(24, 10, (brush) => {
    shade(brush, 1, 7, 22, 3)
    parcel(brush, 0, 0, 24, 9, { paper: '#E2B07A', string: CORAL })
  })
}

/** The cupboard in the back with the kettle on it, 32 by 47. The two cups are for Pat, and in case. */
export function paintKettleCorner() {
  return picture(32, 50, (brush) => {
    brush.drawImage(paintUnits({ wide: 32, tone: 'blue' }), 0, 5)
    brush.drawImage(paintKettle(), 1, 3)
    mug(brush, CREAM, 18, 9)
    mug(brush, TEAL, 24, 11)
  })
}

/** Fitz's cup, for the best marrow, 18 by 20. There is string in it. */
export function paintMarrowCup() {
  return picture(18, 21, (brush) => {
    line(brush, '#E9D9B4', 11, 2, 16, 12)
    roundThing(brush, '#E9D9B4', 5, 0, 8, 7)
    for (const side of [0, 14])
      outlined(brush, YELLOW, side, 6, 4, 6)
    outlined(brush, YELLOW, 3, 4, 12, 10)
    box(brush, '#FFE08A', 4, 5, 3, 7)
    box(brush, PLUM, 7, 13, 4, 4)
    outlined(brush, '#7A4A33', 4, 16, 10, 5)
  })
}

/** Ida's stick, on its new foot, against the arm of the chair, 8 by 26. */
export function paintIdasStick() {
  return picture(9, 27, (brush) => {
    line(brush, PLUM, 1, 2, 7, 24, 3)
    line(brush, '#B87A52', 2, 3, 7, 23)
    outlined(brush, '#B87A52', 0, 0, 7, 4)
    outlined(brush, '#48BDAA', 5, 22, 4, 5)
  })
}

/** Somewhere to write the address, 32 by 45: forms, ink, and a pen on enough chain for a boat. */
export function paintPenDesk() {
  return picture(32, 46, (brush) => {
    brush.drawImage(paintDesk({ wide: 32, tone: 'chestnut' }), 0, 13)
    outlined(brush, '#F3E7CC', 3, 0, 26, 16)
    box(brush, '#8A5A3C', 6, 3, 12, 1)
    box(brush, '#A89880', 6, 6, 18, 1)
    box(brush, '#A89880', 6, 9, 15, 1)
    box(brush, CORAL, 22, 3, 4, 2)
    brush.drawImage(paintPapers(), 4, 19)
    // The pen, and all of that chain, over the edge and round.
    line(brush, PLUM, 19, 20, 25, 25, 2)
    box(brush, '#4B6BE0', 20, 21, 2, 2)
    for (const [x, y] of [[26, 26], [28, 27], [29, 29], [29, 31], [29, 33], [28, 35], [28, 37], [27, 39], [25, 41], [23, 42], [21, 42], [19, 41], [18, 43]] as const)
      box(brush, x % 2 === 0 ? '#EEF2F6' : '#98A1B3', x, y, 2, 1)
  })
}

const CARDS = ['#8FD6CC', '#F7C65A', '#8FA3E8', '#F78E7C', '#BFE6F7', '#7FD48E']

/** A rack of postcards that turns, 22 by 42. The middle one is of the lighthouse. When it is lit again they all go. */
export function paintPostcards(isSoldOut: boolean) {
  return picture(22, 44, (brush) => {
    shade(brush, 3, 40, 16, 4)
    outlined(brush, '#6E7690', 4, 37, 14, 5)
    box(brush, PLUM, 10, 2, 3, 37)
    box(brush, '#C9CED8', 11, 3, 1, 35)
    outlined(brush, '#C9CED8', 8, 0, 7, 4)
    for (let card = 0; card < 6; card++) {
      const x = card % 2 === 0 ? 0 : 11
      const y = 5 + Math.floor(card / 2) * 11
      if (card === 3)
        lighthouseCard(brush, x, y, isSoldOut)
      else
        view(brush, x, y, CARDS[card]!)
    }
  })
}

function view(brush: Brush, x: number, y: number, colour: string) {
  outlined(brush, CREAM, x, y, 11, 10)
  box(brush, colour, x + 2, y + 2, 7, 6)
  box(brush, 'rgba(42, 31, 61, 0.3)', x + 2, y + 6, 7, 2)
}

function lighthouseCard(brush: Brush, x: number, y: number, isSoldOut: boolean) {
  if (isSoldOut) {
    outlined(brush, '#6E7690', x, y, 11, 10)
    box(brush, '#4A5270', x + 2, y + 2, 7, 6)
    return
  }
  outlined(brush, CREAM, x, y, 11, 10)
  box(brush, '#263557', x + 2, y + 2, 7, 6)
  box(brush, CREAM, x + 5, y + 3, 2, 5)
  box(brush, YELLOW, x + 2, y + 3, 3, 1)
  box(brush, YELLOW, x + 7, y + 3, 2, 1)
}

/** Sacks of post, 48 by 34, tied and ready. The one in front is for the harbour, until there is a tram to put it on. */
export function paintSacks(hasHarbour: boolean) {
  return picture(48, 36, (brush) => {
    sack(brush, 15, 2, '#D8C9AC', 'hill')
    sack(brush, 28, 7, '#E9D9B4', 'pier')
    if (hasHarbour)
      sack(brush, 0, 9, '#C9B78E', 'sea')
  })
}

function sack(brush: Brush, x: number, y: number, cloth: string, words: string) {
  shade(brush, x + 1, y + 24, 18, 3)
  outlined(brush, cloth, x + 6, y, 8, 6)
  box(brush, CORAL, x + 7, y + 5, 6, 2)
  outlined(brush, cloth, x + 1, y + 7, 18, 19)
  box(brush, PLUM, x, y + 11, 1, 12)
  box(brush, PLUM, x + 19, y + 11, 1, 12)
  box(brush, 'rgba(255, 255, 255, 0.4)', x + 3, y + 9, 3, 13)
  box(brush, 'rgba(42, 31, 61, 0.18)', x + 14, y + 9, 4, 16)
  outlined(brush, CREAM, x + 1, y + 13, 18, 8)
  writeMiddle(brush, words, x + 1, y + 15, 18, PLUM)
}

/** A parcel nobody has come for, by the desk. */
export const paintLeftParcel = () => paintParcelPacked({ string: TEAL })
