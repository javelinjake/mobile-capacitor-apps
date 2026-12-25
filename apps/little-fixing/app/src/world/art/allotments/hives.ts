import type { Brush } from '../paint'
import { line, oval } from '../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** Joyce's hives, and forty thousand bees, of whom we see a few. */

const WHITE = { face: CREAM, shade: '#D8C9AC', dark: '#C9B78E', leg: '#8A6B4A' }

/** Every hive is in a picture 30 by 48, its feet on the bottom row and its boxes 22 wide in the middle. */
const HIVE = { width: 30, height: 48 }

function stand(brush: Brush) {
  shade(brush, 2, 43, 28, 5, 0.3)
  for (const leg of [6, 20])
    outlined(brush, WHITE.leg, leg, 38, 5, 10)
  outlined(brush, WHITE.dark, 3, 36, 24, 4)
}

/** One box of frames, 22 by `tall`. */
function chamber(brush: Brush, y: number, tall: number, x = 4) {
  outlined(brush, WHITE.face, x, y, 22, tall)
  box(brush, WHITE.shade, x + 1, y + tall - 3, 20, 2)
  box(brush, WHITE.shade, x + 18, y + 1, 3, tall - 2)
  // The slot for a thumb.
  box(brush, WHITE.dark, x + 8, y + 3, 5, 2)
}

function entrance(brush: Brush) {
  box(brush, PLUM, 9, 33, 12, 2)
}

function lid(brush: Brush, y: number, x = 2) {
  outlined(brush, WHITE.dark, x, y, 26, 6)
  box(brush, '#E3D6B4', x + 1, y + 1, 24, 2)
}

/** Nothing the matter with it. */
export function paintHive() {
  return picture(HIVE.width, HIVE.height, (brush) => {
    stand(brush)
    chamber(brush, 26, 12)
    entrance(brush)
    chamber(brush, 16, 11)
    lid(brush, 11)
  })
}

/** With its lid off and its frames falling over, or all of them nine and a half millimetres apart and the lid on. `frame` has somebody on the doorstep. */
export function paintSpacedHive(look: 'broken' | 'mended', frame = 0) {
  return picture(HIVE.width, HIVE.height, (brush) => {
    if (look === 'broken') {
      stand(brush)
      // Frames, every way but up.
      for (const [x, lean] of [[7, -4], [10, 3], [14, -3], [17, 4], [21, 3]] as const) {
        line(brush, PLUM, x, 18, x + lean, 5, 4)
        line(brush, YELLOW, x + 1, 18, x + 1 + lean, 6, 2)
        box(brush, '#A2784A', x + lean, 5, 4, 2)
      }
      chamber(brush, 26, 12)
      entrance(brush)
      chamber(brush, 16, 11)
      // The lid, propped against the side.
      line(brush, PLUM, 25, 46, 28, 25, 4)
      line(brush, WHITE.dark, 26, 45, 28, 26, 2)
      return
    }
    stand(brush)
    chamber(brush, 26, 12)
    entrance(brush)
    chamber(brush, 16, 11)
    // The new ones show along the top of the box, all the same distance from each other.
    box(brush, PLUM, 5, 12, 20, 5)
    for (let gap = 6; gap < 24; gap += 3) {
      box(brush, YELLOW, gap, 13, 2, 3)
      box(brush, '#FFE08A', gap, 13, 2, 1)
    }
    lid(brush, 7)
    if (frame === 1)
      bee(brush, 13, 34)
  })
}

/** Its roof held on with a brick, or with a catch. The brick stays for company. `frame` lifts the loose one in the wind. */
export function paintCaughtHive(look: 'broken' | 'mended', frame = 0) {
  return picture(HIVE.width, HIVE.height, (brush) => {
    stand(brush)
    chamber(brush, 26, 12)
    entrance(brush)
    chamber(brush, 16, 11)
    if (look === 'broken') {
      // Up at one end, with the dark showing under it.
      box(brush, PLUM, 5, 13, 20, 4)
      for (let across = 0; across < 26; across++) {
        const up = Math.round(across * (4 + frame * 2) / 25)
        box(brush, PLUM, 2 + across, 11 - up, 1, 6)
        box(brush, WHITE.dark, 2 + across, 12 - up, 1, 4)
        box(brush, '#E3D6B4', 2 + across, 12 - up, 1, 2)
      }
      cushionAndBrick(brush, 6, 2 - frame)
      return
    }
    lid(brush, 11)
    cushionAndBrick(brush, 8, 2)
    // The catch, and the hook it bites on.
    outlined(brush, CORAL, 21, 13, 6, 9)
    box(brush, '#FF9A86', 22, 14, 2, 6)
    box(brush, PLUM, 23, 18, 2, 1)
    if (frame === 1)
      bee(brush, 9, 34)
  })
}

function cushionAndBrick(brush: Brush, x: number, y: number) {
  outlined(brush, '#8FA3E8', x, y + 6, 15, 4)
  outlined(brush, '#C46A50', x + 2, y, 11, 7)
  box(brush, '#DB8468', x + 3, y + 1, 9, 2)
  box(brush, '#A9543D', x + 6, y + 3, 3, 1)
}

/** 4 by 3, from the side. */
function bee(brush: Brush, x: number, y: number) {
  box(brush, YELLOW, x, y + 1, 4, 2)
  box(brush, PLUM, x + 1, y + 1, 1, 2)
  box(brush, PLUM, x + 3, y + 1, 1, 2)
  box(brush, '#FFFFFF', x + 1, y, 2, 1)
}

/** One bee, wings up or wings down. */
export function paintBee(frame: number) {
  return picture(4, 4, (brush) => {
    box(brush, YELLOW, 0, 2, 4, 2)
    box(brush, PLUM, 1, 2, 1, 2)
    box(brush, PLUM, 3, 2, 1, 2)
    box(brush, '#FFFFFF', 1, frame, 2, 2 - frame)
  })
}

/** The whole hive out on the lawn, talking it over: a cloud of them, 52 by 40, four frames. */
export function paintSwarm(frame: number) {
  return picture(52, 40, (brush) => {
    for (let one = 0; one < 16; one++) {
      const turn = one * 2.4 + frame * 0.9
      const far = 6 + (one * 7) % 17
      bee(brush, Math.round(24 + Math.cos(turn) * far * 1.25), Math.round(18 + Math.sin(turn) * far * 0.85))
    }
  })
}

/** A chair that has been in the sun as long as she has, 20 by 24. */
export function paintDeckchair() {
  return picture(24, 25, (brush) => {
    shade(brush, 1, 21, 22, 4, 0.3)
    line(brush, PLUM, 3, 1, 19, 22, 3)
    line(brush, PLUM, 18, 9, 4, 22, 3)
    line(brush, '#C99A5B', 4, 2, 20, 23)
    line(brush, '#C99A5B', 19, 10, 5, 23)
    for (let step = 0; step < 12; step++) {
      const x = 3 + step
      const y = 2 + Math.round(step * 1.3)
      box(brush, PLUM, x, y, 12, 1)
      box(brush, step % 4 < 2 ? '#FFF3DC' : '#48BDAA', x + 1, y, 10, 2)
    }
    outlined(brush, '#C99A5B', 1, 0, 14, 3)
  })
}

/** What she keeps on the grass by it: a flask and a cup. 13 by 12. */
export function paintFlask() {
  return picture(14, 13, (brush) => {
    outlined(brush, CORAL, 0, 2, 6, 11)
    box(brush, '#FF9A86', 1, 3, 1, 8)
    outlined(brush, '#C9CED8', 1, 0, 4, 4)
    outlined(brush, CREAM, 7, 8, 6, 5)
    box(brush, '#8A5A3C', 8, 9, 4, 1)
    oval(brush, 'rgba(32, 18, 58, 0.24)', 6, 12, 8, 1)
  })
}
