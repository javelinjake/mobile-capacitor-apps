import type { Brush } from '../paint'
import { clawLit, coinPusherLit, gameLit } from '../kit/arcade'
import { boothInside } from '../kit/counters'
import { FLOORS } from '../kit/floors'
import { bulbs, stripLight, stripLightLit } from '../kit/lamps'
import { write, writeMiddle } from '../kit/letters'
import { FEET, PAPERS } from '../kit/papers'
import { roomPicture, roomShell } from '../kit/rooms'
import { line, oval, roundThing } from '../kit/shapes'
import { mat, wayOut } from '../kit/ways'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'
import { GHOST_TRAIN, ghostTrain, ghostTrainLit } from './ghost-train'

/** Mr Cole's arcade, 14 by 10. It is dark, and the carpet is not. */
const SHAPE = { across: 14, down: 10, tall: 54, front: 12 }
export const ARCADE_PICTURE = roomPicture(SHAPE)
const { left, top, width, height } = ARCADE_PICTURE

/** From the first tile. The booth's window is where he is. */
export const BOOTH = { x: 4, feet: 49 }
export const TRAIN = { x: 128, y: 48 - GHOST_TRAIN.height }
/** What is plugged in along the wall, and in the middle. */
export const GAMES = [
  { name: 'gulls', x: 3, feet: 113, shows: 'gulls', tone: 'coral' },
  { name: 'tram', x: 34, feet: 113, shows: 'tram', tone: 'yellow' },
] as const
export const PUSHER = { x: 48, feet: 18 }
/** The light over the pennies. It is the saddest one. */
export const SADDEST = { x: 54, y: -45, wide: 36 }
export const CLAW = { x: 79, feet: 113 }

export function paintArcade() {
  return picture(width, height, (brush) => {
    roomShell(brush, SHAPE, { wall: PAPERS.night, foot: FEET.plum, floor: FLOORS.arcade, frame: '#241A3C' })
    brush.translate(left, top)
    neonGull(brush, 9, -38, false)
    stripLight(brush, SADDEST.x, SADDEST.y, SADDEST.wide)
    boothInside(brush, BOOTH.x, BOOTH.feet - 50)
    ghostTrain(brush, TRAIN.x, TRAIN.y)
    // Where everybody has stood, for thirty years, to lose the same two pounds.
    for (const [x, y, wide] of [[6, 114, 52], [80, 114, 32], [144, 112, 30], [50, 18, 46]] as const)
      oval(brush, 'rgba(255, 233, 200, 0.12)', x, y, wide, 14)
    rope(brush)
    mat(brush, 108, 147, { tone: 'wine', wide: 24 })
    wayOut(brush, 110, 160, { door: 'yellow' })
  })
}

/** A gull in glass tube, over the games, going for a chip. It is the only thing Mr Cole has ever bought new. */
function neonGull(brush: Brush, x: number, y: number, isLit: boolean) {
  const bends = [[[0, 8], [8, 2], [15, 9]], [[15, 9], [22, 2], [30, 8]], [[13, 11], [15, 13], [18, 11]]] as const
  for (const [index, points] of bends.entries()) {
    const colour = isLit ? index === 2 ? '#FFE9A8' : '#FFD3E8' : index === 2 ? YELLOW : '#F093B4'
    points.slice(1).forEach(([toX, toY], step) => {
      const [fromX, fromY] = points[step]!
      if (!isLit)
        line(brush, PLUM, x + fromX - 1, y + fromY - 1, x + toX - 1, y + toY - 1, 4)
      line(brush, colour, x + fromX, y + fromY, x + toX, y + toY, 2)
    })
  }
}

/** A rope to queue along, for the ghost train. */
function rope(brush: Brush) {
  for (const x of [130, 218]) {
    shade(brush, x - 1, 60, 8, 3, 0.3)
    outlined(brush, YELLOW, x, 48, 4, 14)
    roundThing(brush, '#FFE08A', x - 1, 45, 6, 6)
  }
}

export function paintArcadeLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    neonGull(brush, 9, -38, true)
    ghostTrainLit(brush, TRAIN.x, TRAIN.y)
    box(brush, 'rgba(255, 217, 138, 0.35)', BOOTH.x + 6, BOOTH.feet - 34, 28, 6)
    coinPusherLit(brush, PUSHER.x, PUSHER.feet - 52)
    clawLit(brush, CLAW.x, CLAW.feet - 62)
  })
}

/** The bulbs along the top of the wall, and round the ghost train. Two frames, the size of the wall. */
export function paintWallBulbs(frame: number) {
  return picture(224, 60, (brush) => {
    bulbs(brush, 2, 1, 122, { frame })
    bulbs(brush, TRAIN.x + 8, 2, 80, { frame })
    bulbs(brush, TRAIN.x + 8, 16, 80, { frame: frame + 1 })
  })
}

/** That light, when it is on. */
export const paintSaddest = () => picture(SADDEST.wide, 8, brush => stripLightLit(brush, 0, 0, SADDEST.wide))

/** A game's screen by itself, for the dark: 26 by 50. */
export const paintGameLit = (shows: 'gulls' | 'tram', frame: number) => picture(26, 50, brush => gameLit(brush, 0, 0, { shows, frame }))

/** One machine that is out of order, and has been since it came: 32 by 54. */
export function paintSleeping() {
  return picture(32, 54, (brush) => {
    shade(brush, 0, 50, 32, 4, 0.3)
    // The sheet over it, and its feet.
    outlined(brush, '#5A5280', 4, 40, 24, 13)
    for (let x = 0; x < 32; x++) {
      const top = x < 3 || x > 28 ? 4 : x < 6 || x > 25 ? 1 : 0
      const hem = 45 + Math.round(Math.sin(x / 2.6) * 1.6)
      box(brush, PLUM, x, top, 1, hem - top + 1)
      if (x > 0 && x < 31)
        box(brush, x % 9 < 2 ? '#C2B7DC' : '#DCD3EE', x, top + 1, 1, hem - top - 1)
    }
    box(brush, '#EFE9FA', 5, 2, 20, 2)
    outlined(brush, '#FFFDF4', 5, 14, 22, 16)
    box(brush, CORAL, 14, 13, 4, 3)
    writeMiddle(brush, 'Out', 5, 18, 22, '#B23F3A')
    for (const row of [25, 27])
      box(brush, '#8E8598', 9, row, row === 25 ? 14 : 9, 1)
  })
}

/** "Change given": a board on legs, 18 by 24. */
export function paintNotice() {
  return picture(22, 25, (brush) => {
    shade(brush, 1, 21, 20, 4, 0.3)
    for (const x of [3, 16])
      outlined(brush, '#7A4A33', x, 12, 3, 12)
    outlined(brush, '#A2683A', 0, 0, 22, 18)
    box(brush, '#33294A', 2, 2, 18, 14)
    write(brush, '£', 9, 4, '#FFE08A')
    box(brush, CREAM, 5, 11, 12, 1)
    box(brush, CREAM, 7, 13, 8, 1)
  })
}

/** A bucket of teal plastic pennies somebody won and forgot, 12 by 12. */
export function paintBucket() {
  return picture(13, 14, (brush) => {
    shade(brush, 0, 11, 13, 3, 0.3)
    outlined(brush, TEAL, 1, 3, 11, 10)
    box(brush, '#48BDAA', 2, 4, 2, 8)
    box(brush, '#F2B53A', 2, 2, 9, 3)
    box(brush, '#FFE9A8', 4, 1, 3, 2)
    box(brush, PLUM, 1, 5, 11, 1)
  })
}

/** Madame Zena, 28 by 48, in her box. Two frames: she looks at the ball, and then she looks at you. */
export function paintFortune(frame: number) {
  return picture(28, 48, (brush) => {
    shade(brush, 0, 44, 28, 4, 0.3)
    outlined(brush, '#2B7A72', 1, 6, 26, 40)
    outlined(brush, YELLOW, 0, 0, 28, 9)
    writeMiddle(brush, 'Zena', 0, 2, 28, '#7E2B30')
    outlined(brush, '#1B2A52', 3, 10, 22, 21)
    // A shawl, a face, and a gold coin on her forehead.
    roundThing(brush, '#C2406B', 7, 11, 14, 15)
    roundThing(brush, '#E6B48C', 9, 14, 10, 10)
    box(brush, '#FFE08A', 13, 13, 2, 2)
    for (const eye of [11, 16])
      box(brush, PLUM, eye, 18 + (frame === 0 ? 1 : 0), 1, frame === 0 ? 1 : 2)
    box(brush, CORAL, 13, 21, 2, 1)
    roundThing(brush, frame === 0 ? '#BFE6F7' : '#9BE6D4', 10, 24, 8, 8)
    box(brush, '#FFFFFF', 12, 25, 2, 2)
    outlined(brush, '#175A5C', 0, 30, 28, 5)
    box(brush, YELLOW, 4, 37, 6, 1)
    outlined(brush, '#33294A', 15, 37, 9, 6)
    box(brush, '#FFFDF4', 17, 39, 5, 5)
  })
}

/** Only the ball and the name, for the dark. */
export function paintFortuneLit(frame: number) {
  return picture(28, 48, (brush) => {
    writeMiddle(brush, 'Zena', 0, 2, 28, '#7E2B30')
    roundThing(brush, frame === 0 ? '#BFE6F7' : '#9BE6D4', 10, 24, 8, 8)
    box(brush, '#FFFFFF', 12, 25, 2, 2)
  })
}
