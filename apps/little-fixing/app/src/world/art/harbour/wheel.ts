import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { line, oval, roundThing } from '../kit/shapes'
import { bulbs } from '../kit/signs'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, TEAL, YELLOW } from '../paint'

/** Olwen's: the big wheel, the gates in front of it, and the gearbox with the little door. */

const RADIUS = 46
const CABINS = 8
/** Cabins come round in fours, so half a turn brings it back to where it was. */
export const TURNS = 24
const COLOURS = [CORAL, YELLOW, TEAL, '#8FA3E8']
const FADED = ['#B9807A', '#BFA878', '#7FA09C', '#9A9CB8']
/** The hub, in a picture 116 wide and 122 tall. */
const HUB = { x: 58, y: 54 }

const onRim = (angle: number, reach: number) => ({ x: Math.round(HUB.x + Math.sin(angle) * reach), y: Math.round(HUB.y - Math.cos(angle) * reach) })

/** The wheel, `turn` steps round. Still, it is faded, and one cabin hangs crooked. */
export function paintBigWheel(isTurning: boolean, turn = 0) {
  return picture(116, 122, (brush) => {
    const spin = isTurning ? turn / TURNS * Math.PI : 0.12
    const rim = isTurning ? CREAM : '#CFC4B4'
    legs(brush)
    ring(brush, RADIUS, PLUM, 4)
    ring(brush, RADIUS - 8, PLUM, 3)
    for (let spoke = 0; spoke < CABINS; spoke++) {
      const { x, y } = onRim(spin + spoke / CABINS * Math.PI * 2, RADIUS)
      line(brush, PLUM, HUB.x - 1, HUB.y - 1, x - 1, y - 1, 3)
    }
    for (let spoke = 0; spoke < CABINS; spoke++) {
      const { x, y } = onRim(spin + spoke / CABINS * Math.PI * 2, RADIUS)
      line(brush, rim, HUB.x, HUB.y, x, y)
    }
    ring(brush, RADIUS, rim, 2)
    ring(brush, RADIUS - 8, isTurning ? '#D8C9AC' : '#B5A996', 1)
    roundThing(brush, isTurning ? CORAL : '#B9807A', HUB.x - 6, HUB.y - 6, 13, 13)
    roundThing(brush, isTurning ? YELLOW : '#BFA878', HUB.x - 3, HUB.y - 3, 7, 7)
    for (let cabin = 0; cabin < CABINS; cabin++) {
      const { x, y } = onRim(spin + cabin / CABINS * Math.PI * 2, RADIUS)
      cabinAt(brush, x, y, (isTurning ? COLOURS : FADED)[cabin % 4]!, !isTurning && cabin === 5 ? 2 : 0)
    }
  })
}

function legs(brush: Brush) {
  shade(brush, 14, 117, 90, 5, 0.26)
  for (const [foot, colour] of [[24, '#33456E'], [90, '#4F6FA8']] as const) {
    line(brush, PLUM, HUB.x - 2, HUB.y, foot - 2, 117, 6)
    line(brush, colour, HUB.x - 1, HUB.y, foot - 1, 117, 4)
  }
  outlined(brush, '#33456E', 36, 92, 45, 5)
  outlined(brush, '#33456E', 14, 115, 22, 6)
  outlined(brush, '#33456E', 80, 115, 22, 6)
}

function ring(brush: Brush, reach: number, colour: string, thick: number) {
  for (let step = 0; step < 400; step++) {
    const { x, y } = onRim(step / 400 * Math.PI * 2, reach)
    box(brush, colour, x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick)
  }
}

/** A cabin hangs from the rim, and stays the right way up. 13 by 13. */
function cabinAt(brush: Brush, x: number, y: number, colour: string, lean: number) {
  outlined(brush, colour, x - 6 + lean, y - 1, 13, 12)
  box(brush, 'rgba(255, 255, 255, 0.35)', x - 5 + lean, y, 11, 1)
  box(brush, '#33284A', x - 4 + lean, y + 2, 9, 4)
  box(brush, 'rgba(32, 18, 58, 0.24)', x - 5 + lean, y + 8, 11, 2)
  box(brush, PLUM, x - 7, y - 2 + lean, 15, 2)
  box(brush, colour, x - 5, y - 3 + lean, 11, 1)
}

/** Its bulbs after dark, round the rim. Two frames. */
export function paintWheelBulbs(frame: number) {
  return picture(116, 122, (brush) => {
    for (let bulb = 0; bulb < 40; bulb++) {
      const { x, y } = onRim(bulb / 40 * Math.PI * 2, RADIUS)
      if ((bulb + frame) % 2 === 0)
        box(brush, ['#FFF3C4', '#FFD98A', '#FF9A86', '#9BE6D4'][Math.floor(bulb / 2) % 4]!, x - 1, y - 1, 2, 2)
      const inner = onRim(bulb / 40 * Math.PI * 2, RADIUS - 8)
      if ((bulb + frame) % 4 === 1)
        box(brush, '#FFE9A8', inner.x, inner.y, 1, 1)
    }
    oval(brush, '#FFF3C4', HUB.x - 2, HUB.y - 2, 5, 5)
  })
}

/** The gates, 68 by 62: two pillars, the name over the top, and iron gates between. Two tiles to walk through, 18 in. */
export function paintGates(isOpen: boolean, frame = 0) {
  return picture(68, 62, (brush) => {
    shade(brush, 0, 58, 68, 4, 0.26)
    if (isOpen) {
      // Swung right back against the pillars.
      for (const x of [16, 46])
        ironGate(brush, x, 6)
    }
    else {
      ironGate(brush, 17, 17)
      ironGate(brush, 34, 17)
      // A chain, twice round, and a padlock that means it.
      box(brush, PLUM, 27, 43, 14, 4)
      for (let link = 0; link < 6; link++)
        box(brush, link % 2 === 0 ? '#C9D3DF' : '#8E8598', 28 + link * 2, 44, 2, 2)
      outlined(brush, YELLOW, 30, 46, 8, 8)
      box(brush, PLUM, 33, 49, 2, 3)
    }
    for (const x of [0, 52])
      pillar(brush, x)
    outlined(brush, isOpen ? '#C2406B' : '#9A5A72', 2, 2, 64, 17)
    box(brush, isOpen ? '#E16E9A' : '#B57A8E', 3, 3, 62, 2)
    box(brush, PLUM, 7, 7, 54, 9)
    writeMiddle(brush, 'the pier', 7, 9, 54, isOpen ? '#FFE08A' : '#B9AED0')
    if (isOpen) {
      bulbs(brush, 6, 4, 58, frame)
      bulbs(brush, 6, 16, 58, frame + 1)
    }
  })
}

/** The sign over the gates after dark. */
export function paintGatesLit(frame: number) {
  return picture(68, 62, (brush) => {
    writeMiddle(brush, 'the pier', 7, 9, 54, '#FFF3C4')
    bulbs(brush, 6, 4, 58, frame, true)
    bulbs(brush, 6, 16, 58, frame + 1, true)
  })
}

function pillar(brush: Brush, x: number) {
  outlined(brush, '#D9CFC0', x, 14, 16, 47)
  box(brush, '#EFE7DB', x + 1, 15, 4, 44)
  box(brush, '#A89C8C', x + 12, 15, 3, 45)
  for (const joint of [24, 34, 44])
    box(brush, '#A89C8C', x + 1, joint, 14, 1)
  outlined(brush, '#C2B6A6', x - (x === 0 ? 0 : 1), 54, 17, 8)
}

/** One iron gate, 17 wide seen from in front, or 6 when it stands open. */
function ironGate(brush: Brush, x: number, wide: number) {
  box(brush, PLUM, x, 25, wide, 3)
  box(brush, PLUM, x, 53, wide, 3)
  box(brush, '#4F6FA8', x, 25, wide, 1)
  for (let bar = 0; bar < wide; bar += 4) {
    box(brush, PLUM, x + bar, 21, 3, 37)
    box(brush, '#33456E', x + bar + 1, 22, 1, 35)
    box(brush, YELLOW, x + bar + 1, 20, 1, 2)
  }
}

const COG = { x: 16, y: 21 }

/** The gearbox, 34 by 48, the size of a wardrobe. Broken: the little door hangs open on a gear with no teeth. Mended: they go round. */
export function paintGearbox(isMended: boolean, turn = 0) {
  return picture(34, 48, (brush) => {
    shade(brush, 0, 44, 34, 4, 0.26)
    outlined(brush, isMended ? '#2B8C7E' : '#5E7A78', 1, 4, 32, 43)
    box(brush, isMended ? '#48BDAA' : '#7F9896', 2, 5, 3, 41)
    box(brush, isMended ? '#1E6B62' : '#48605E', 28, 5, 4, 41)
    outlined(brush, isMended ? CORAL : '#A87068', 0, 0, 34, 7)
    box(brush, 'rgba(255, 255, 255, 0.3)', 1, 1, 32, 1)
    // The window in it.
    outlined(brush, '#33284A', 4, 9, 25, 25)
    if (isMended) {
      cog(brush, COG.x - 3, COG.y + 2, 8, 8, turn, YELLOW, '#C98622')
      cog(brush, COG.x + 8, COG.y - 6, 5, 6, -turn, CREAM, '#D8C9AC')
      roundThing(brush, '#5BE0A0', 24, 37, 6, 6)
    }
    else {
      oval(brush, '#8E8598', COG.x - 8, COG.y - 6, 17, 17)
      oval(brush, '#6E667C', COG.x - 6, COG.y - 4, 13, 13)
      oval(brush, '#33284A', COG.x - 2, COG.y, 5, 5)
      // Its teeth, along the bottom.
      for (const [x, y] of [[6, 31], [10, 32], [15, 31], [21, 32], [25, 31]] as const)
        box(brush, '#A9B4C2', x, y, 2, 1)
      roundThing(brush, '#5A3440', 24, 37, 6, 6)
      // The little door, off one hinge.
      for (let row = 0; row < 17; row++) {
        box(brush, PLUM, 1 - Math.floor(row / 9), 29 + row, 9, 1)
        if (row > 0 && row < 16)
          box(brush, '#7F9896', 2 - Math.floor(row / 9), 29 + row, 7, 1)
      }
    }
    writeMiddle(brush, isMended ? 'wheel' : 'mind', 1, 38, 24, '#FFF3DC')
  })
}

function cog(brush: Brush, x: number, y: number, reach: number, teeth: number, turn: number, face: string, dark: string) {
  for (let tooth = 0; tooth < teeth; tooth++) {
    const angle = (tooth + turn / 4) / teeth * Math.PI * 2
    box(brush, dark, Math.round(x + Math.sin(angle) * (reach + 1)) - 1, Math.round(y - Math.cos(angle) * (reach + 1)) - 1, 3, 3)
  }
  oval(brush, face, x - reach, y - reach, reach * 2 + 1, reach * 2 + 1)
  oval(brush, dark, x - reach + 3, y - reach + 3, reach * 2 - 5, reach * 2 - 5)
  oval(brush, '#33284A', x - 1, y - 1, 3, 3)
}
