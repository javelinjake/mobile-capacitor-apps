import type { Brush } from '../paint'
import { FLOORS } from '../kit/floors'
import { bend, roomPicture, roundShell } from '../kit/rooms'
import { oval } from '../kit/shapes'
import { stairsDown } from '../kit/ways'
import { box, outlined, picture, PLUM, scatter, shade } from '../paint'

/** The top of the lighthouse: round, 13 by 9, and nearly all of it window. */

const SHAPE = { across: 13, down: 9, tall: 82, front: 20 }
const DEEP = 46
const ROOM = roomPicture(SHAPE)
const INSIDE = SHAPE.across * 16
const FLOOR = SHAPE.down * 16
const bendAt = (x: number) => bend(INSIDE, x, DEEP)
/** How far down the view goes when you walk about. */
export const LENS_ROOM_TALL = ROOM.height + 12
/** The room, as much of the outside at each side of it as a wide screen shows, and more sea below for when the view moves up over somebody’s words. */
export const LENS_ROOM_PICTURE = { left: 112, top: ROOM.top, width: INSIDE + 224, height: LENS_ROOM_TALL + 40 }
const { left, top, width, height } = LENS_ROOM_PICTURE
/** Where the picture starts and stops, from the first tile. */
const EDGE = { left: -left, top: -top, right: INSIDE + 112, bottom: height - top }

/** The glass, up the wall from the floor: from the top of it, and how deep. */
const GLASS = { y: -78, tall: 54 }
/** Where the sea stops, all the way round. */
const HORIZON = -44

const IRON = { light: '#8FA9D8', main: '#4F6FA8', dark: '#33456E' }

export function paintLensRoom() {
  const shell = picture(ROOM.width, ROOM.height, (brush) => {
    roundShell(brush, SHAPE, { deep: DEEP, wall, foot: { tall: 4, paint: foot }, floor: FLOORS.planks })
    brush.translate(ROOM.left, ROOM.top)
    ring(brush)
  })
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    // Only the room out of it. What is round the room is the night, and that is a sprite.
    for (let x = 0; x < INSIDE; x++) {
      const from = bendAt(x) - SHAPE.tall
      const tall = FLOOR - bendAt(x) - from
      brush.drawImage(shell, x + ROOM.left, from + ROOM.top, 1, tall, x, from, 1, tall)
    }
  })
}

/** Below the glass: an iron wall, up to your waist, with a brass rail along the top of it. */
function wall(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, IRON.dark, x, y, wide, tall)
  const sill = y + tall - 20
  box(brush, IRON.main, x, sill, wide, 20)
  box(brush, IRON.light, x, sill + 4, wide, 1)
  box(brush, IRON.dark, x, sill + 15, wide, 1)
  for (let panel = 8; panel < wide; panel += 26) {
    box(brush, IRON.dark, x + panel - 1, sill + 4, 1, 16)
    box(brush, IRON.light, x + panel, sill + 4, 1, 16)
    box(brush, '#A9BCE4', x + panel + 6, sill + 9, 2, 2)
  }
  box(brush, PLUM, x, sill - 1, wide, 5)
  box(brush, '#E9B13F', x, sill, wide, 3)
  box(brush, '#FFE08A', x, sill, wide, 1)
}

function foot(brush: Brush, x: number, y: number, wide: number, tall: number) {
  box(brush, IRON.dark, x, y, wide, tall)
}

/** The track the gear goes round on, let into the floor. */
const MIDDLE = { x: 104, y: 92 }
function ring(brush: Brush) {
  const put = (colour: string, wide: number, tall: number) => oval(brush, colour, MIDDLE.x - wide / 2, MIDDLE.y - tall / 2, wide, tall)
  shade(brush, 52, 114, 104, 4, 0.12)
  put('#6A4A36', 118, 58)
  put('#A98A6A', 116, 56)
  put('#6A4A36', 110, 52)
  put('#33305A', 108, 50)
  put('#45417A', 84, 38)
}

export type Time = 'day' | 'gold' | 'dusk' | 'night'

const SKIES: Record<Time, readonly string[]> = {
  day: ['#8CCBEF', '#A7DBF4', '#C8EBF7', '#DAF2F7'],
  gold: ['#C3BAEC', '#DDC0DE', '#F2CACB', '#FFE6BE'],
  dusk: ['#8C8FE0', '#B29CE0', '#FFC9C0', '#FFF2A2'],
  night: ['#3C4090', '#444A9E', '#4E55AE', '#5C65C0'],
}
const SEAS: Record<Time, readonly [near: string, far: string, glint: string]> = {
  day: ['#4FA3C6', '#6DB7D2', '#BFE4EE'],
  gold: ['#A48CC4', '#D9ADC0', '#FFE6BE'],
  dusk: ['#7A79C0', '#A58CC8', '#FFD9C4'],
  night: ['#2F3A90', '#3A46A4', '#7480D8'],
}

/** What is outside, all the way round. It shows through the panes, and past both sides of the room. The horizon stays level, because it does. */
export function paintPanes(time: Time) {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    outsideOnly(brush, () => {
      sky(brush, time)
      sea(brush, time)
      if (time !== 'night')
        gulls(brush)
      land(brush, time)
      balcony(brush)
    })
    bars(brush)
    rim(brush)
    stairsDown(brush, 90, FLOOR, { kind: 'wood', runner: 'none', post: 'brass' })
  })
}

/** The same windows with nothing but fog in them. The rail is still there to hold on to, and that is as far as you can see. */
export function paintFogOutside(isNight: boolean) {
  const [thick, wisp] = isNight ? ['#5F68AE', '#6B74BA'] : ['#D3DEE6', '#E4ECF0']
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    outsideOnly(brush, () => {
      box(brush, thick, EDGE.left, EDGE.top, width, height)
      for (let index = 0; index < 60; index++)
        box(brush, wisp, EDGE.left + Math.floor(scatter(index, 1, 731) * width), EDGE.top + 2 * Math.floor(scatter(index, 2, 731) * height / 2), 20 + Math.floor(scatter(index, 3, 731) * 40), 2)
      balcony(brush)
    })
    bars(brush)
    rim(brush)
    stairsDown(brush, 90, FLOOR, { kind: 'wood', runner: 'none', post: 'brass' })
  })
}

/** Nothing on the floor, or on the iron below the glass. */
function outsideOnly(brush: Brush, paint: () => void) {
  brush.save()
  brush.beginPath()
  brush.rect(EDGE.left, EDGE.top, left, height)
  brush.rect(INSIDE, EDGE.top, EDGE.right - INSIDE, height)
  for (let x = 0; x < INSIDE; x++) {
    const glass = GLASS.y + bendAt(x)
    brush.rect(x, EDGE.top, 1, glass + GLASS.tall - EDGE.top)
    brush.rect(x, FLOOR - bendAt(x), 1, height)
  }
  brush.clip()
  paint()
  brush.restore()
}

/** The gallery that goes round the outside, with a rail on it to hold on to. */
function balcony(brush: Brush) {
  const wide = INSIDE + 36
  for (let x = 0; x < wide; x++) {
    const across = x - 18
    const round = bend(wide, x, DEEP + 10)
    const y = FLOOR + 12 - round
    const from = across < 0 || across >= INSIDE ? 6 + round : y - 14
    box(brush, '#5B5684', across, from, 1, y - from)
    box(brush, '#7A74A4', across, y - 2, 1, 1)
    box(brush, '#332F5C', across, y, 1, 5)
    rail(brush, across, y, x % 13 === 6)
    // It goes on round the back, where the room is in front of it.
    if (from < y - 14)
      rail(brush, across, from + 2, x % 13 === 6)
  }
}

function rail(brush: Brush, x: number, y: number, isPost: boolean) {
  if (isPost)
    box(brush, IRON.light, x, y - 13, 2, 12)
  box(brush, PLUM, x, y - 14, 1, 1)
  box(brush, IRON.light, x, y - 13, 1, 1)
  box(brush, IRON.dark, x, y - 7, 1, 1)
}

/** The iron the glass stands on, along the front, where you can only see the top of it. */
function rim(brush: Brush) {
  for (let x = 0; x < INSIDE; x++) {
    const y = FLOOR - bendAt(x)
    box(brush, IRON.main, x, y - 1, 1, 3)
    box(brush, IRON.light, x, y - 1, 1, 1)
    box(brush, PLUM, x, y + 2, 1, 1)
    box(brush, IRON.dark, x, GLASS.y + bendAt(x) - 4, 1, 4)
    box(brush, IRON.light, x, GLASS.y + bendAt(x) - 4, 1, 1)
  }
  for (const side of [-3, INSIDE]) {
    const from = GLASS.y + bendAt(0) - 4
    outlined(brush, IRON.main, side, from, 4, FLOOR - bendAt(0) - from + 2)
  }
}

function sky(brush: Brush, time: Time) {
  const bands = SKIES[time]
  const deep = (HORIZON - EDGE.top) / bands.length
  bands.forEach((colour, band) => box(brush, colour, EDGE.left, Math.round(EDGE.top + band * deep), width, Math.ceil(deep) + 1))
  if (time === 'night')
    return
  const cloud = { day: '#FFFFFF', gold: '#FFF2DC', dusk: '#FFE6D0' }[time]
  for (const [x, y, wide] of [[58, -66, 26], [96, -60, 34], [146, -68, 24], [-92, -70, 40], [-40, -58, 26], [232, -66, 36], [276, -56, 30]] as const)
    oval(brush, cloud, x, y, wide, 6)
}

function sea(brush: Brush, time: Time) {
  const [near, far, glint] = SEAS[time]
  box(brush, near, EDGE.left, HORIZON, width, EDGE.bottom - HORIZON)
  box(brush, far, EDGE.left, HORIZON, width, 5)
  for (let wave = 0; wave < 420; wave++)
    box(brush, glint, EDGE.left + Math.floor(scatter(wave, 1, 721) * width), HORIZON + 2 + Math.floor(scatter(wave, 2, 721) * (EDGE.bottom - HORIZON)), 2 + Math.floor(scatter(wave, 3, 721) * 4), 1)
}

function gulls(brush: Brush) {
  for (const [x, y] of [[76, -56], [84, -52], [132, -58], [-60, -30], [-52, -24], [250, -20]] as const) {
    for (const [across, down] of [[0, 0], [1, 1], [2, 0], [-1, 0], [3, 0]] as const)
      box(brush, '#FFFFFF', x + across, y + down, 1, 1)
  }
}

/** The village, from the pier up to the dome on its hill, and no bigger than your hand. */
const HOUSES = Array.from({ length: 24 }, (_, house) => ({ x: 122 + house * 5, feet: HORIZON + 10 + Math.round(scatter(house, 1, 723) * 4) }))
const HILL = { x: 185, wide: 50 }

function land(brush: Brush, time: Time) {
  const [green, dark] = { day: ['#7EBB86', '#5FA052'], gold: ['#A9B088', '#8C9A6E'], dusk: ['#9A9AB0', '#7F82A0'], night: ['#39517E', '#2F4470'] }[time] as [string, string]
  for (let x = 114; x < EDGE.right; x++) {
    const rise = Math.round(5 + 17 * Math.exp(-(((x - HILL.x) / HILL.wide * 2) ** 2)))
    box(brush, green, x, HORIZON - rise + 10, 1, rise + 4 + Math.round(Math.sin(x / 7) * 2))
    box(brush, dark, x, HORIZON - rise + 10, 1, 1)
  }
  // The dome, with somebody up.
  oval(brush, IRON.dark, HILL.x - 4, HORIZON - 17, 9, 9)
  box(brush, '#D6CFC9', HILL.x - 3, HORIZON - 13, 7, 4)
  for (const [index, { x, feet }] of HOUSES.entries()) {
    box(brush, ['#EFE0C8', '#F0C9A8', '#D6E8EE'][index % 3]!, x, feet - 4, 4, 4)
    box(brush, ['#C4684F', '#5F6C8E', '#4F8F7A'][index % 3]!, x, feet - 6, 4, 2)
  }
  // The pier goes out from the end of it.
  box(brush, '#B98560', 102, HORIZON + 15, 24, 2)
  oval(brush, '#E4685A', 110, HORIZON + 4, 11, 11)
  oval(brush, SEAS[time][0], 112, HORIZON + 6, 7, 7)
}

/** The iron between the panes, leaning in at the top, and one bar across. */
function bars(brush: Brush) {
  for (let x = 0; x < INSIDE; x++) {
    const y = GLASS.y + bendAt(x)
    box(brush, PLUM, x, y, 1, 1)
    box(brush, IRON.dark, x, y + 34, 1, 2)
    box(brush, IRON.light, x, y + 34, 1, 1)
  }
  for (let bar = -4; bar <= 4; bar++) {
    const x = Math.round(INSIDE / 2 + bar * 23)
    if (x < 1 || x > INSIDE - 3)
      continue
    box(brush, PLUM, x - 1, GLASS.y + bendAt(x), 5, GLASS.tall)
    box(brush, IRON.main, x, GLASS.y + bendAt(x), 3, GLASS.tall)
    box(brush, IRON.light, x, GLASS.y + bendAt(x), 1, GLASS.tall)
  }
  // The light off the sky, across each pane.
  for (let pane = -4; pane < 4; pane++) {
    const x = Math.round(INSIDE / 2 + pane * 23) + 8
    for (let glint = 0; glint < 8; glint++)
      box(brush, 'rgba(255, 255, 255, 0.35)', x + 8 - glint, GLASS.y + bendAt(x) + 6 + glint, 2, 1)
  }
}

/** Stars, and everybody’s windows, for a sprite that shines. */
export function paintPanesLit() {
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    outsideOnly(brush, () => {
      for (let star = 0; star < 170; star++) {
        const x = EDGE.left + Math.floor(scatter(star, 1, 725) * width)
        const y = EDGE.top + Math.floor(scatter(star, 2, 725) * (HORIZON - EDGE.top - 3))
        const isOnABar = x > -5 && x < INSIDE + 5 && ((x - INSIDE / 2 + 230) % 23 < 4 || Math.abs(y - GLASS.y - bendAt(x)) < 6)
        if (!isOnABar && !(x > 150 && y > HORIZON - 14))
          box(brush, scatter(star, 3, 725) < 0.6 ? '#FFFFFF' : '#A9AEEE', x, y, 1, 1)
      }
      for (const [index, { x, feet }] of HOUSES.entries())
        box(brush, index % 4 === 3 ? '#FF9A86' : '#FFE08A', x + 1 + index % 2, feet - 3, 1, 2)
      box(brush, '#FFE08A', HILL.x, HORIZON - 12, 1, 2)
      for (let bulb = 0; bulb < 8; bulb++)
        box(brush, ['#FF9A86', '#FFE08A', '#8FEBD8'][bulb % 3]!, 103 + bulb * 3, HORIZON + 14, 1, 1)
      // What the sea does with it.
      for (let dash = 0; dash < 16; dash++)
        box(brush, 'rgba(255, 224, 138, 0.5)', 104 + Math.floor(scatter(dash, 1, 727) * 80), HORIZON + 18 + Math.floor(scatter(dash, 2, 727) * 12), 3, 1)
    })
  })
}

/** Lights a long way out that come on once there is something to answer: two ships. One of them blinks. */
export function paintShips(isBright: boolean) {
  return picture(60, 10, (brush) => {
    for (const x of [4, 42])
      box(brush, '#1B2268', x, 6, 9, 2)
    outlined(brush, '#FFE08A', 7, 3, 3, 3)
    if (isBright)
      box(brush, '#FFFFFF', 46, 3, 2, 2)
  })
}

/** How many places the light stops at on its way round. It has two arms, so that is half way, and then it all starts again. */
export const ARM_STEPS = 16
/** Where the lamp is, how far off the sea is, and how much flatter it looks from up here. */
const LAMP = { x: INSIDE / 2, y: 30, far: 230, flat: 0.34 }

/** Two arms of the light, out through the glass and over the water. */
export function paintArms(step: number) {
  const pointing = step / ARM_STEPS * Math.PI + Math.PI / 4
  return picture(width, height, (brush) => {
    brush.translate(left, top)
    outsideOnly(brush, () => {
      for (let y = EDGE.top; y < EDGE.bottom; y += 2) {
        for (let x = EDGE.left; x < EDGE.right; x += 2) {
          const [across, away] = [x - LAMP.x, (LAMP.y - y) / LAMP.flat]
          // How far off the arm it is. The other arm is half way round.
          const off = Math.abs(Math.sin(Math.atan2(across, away) - pointing))
          const strength = (1 - off / 0.2) * Math.max(0, 1 - Math.hypot(across, away) / LAMP.far * 0.55)
          if (off < 0.2 && strength > 0.04)
            box(brush, `rgba(255, 240, 190, ${Math.ceil(strength * 6) / 9})`, x, y, 2, 2)
        }
      }
    })
  })
}

/** Somebody has hung a lamp on the post at the top of the stairs. 10 by 13. */
export function paintPostLamp() {
  return picture(10, 13, (brush) => {
    outlined(brush, '#E9B13F', 3, 0, 4, 3)
    outlined(brush, '#E9B13F', 0, 2, 10, 4)
    outlined(brush, '#A9B7CC', 1, 5, 8, 6)
    outlined(brush, '#33456E', 0, 10, 10, 3)
  })
}

export function paintPostLampLit(frame: number) {
  return picture(10, 13, (brush) => {
    box(brush, '#FFD98A', 2, 6, 6, 4)
    box(brush, '#FFFFFF', 4, 7 + frame, 2, 2)
  })
}
