import type { Brush } from '../paint'
import { fence, fenceDown } from '../kit/fences'
import { raisedBed } from '../kit/ground'
import { write } from '../kit/letters'
import { line } from '../kit/shapes'
import { marrowLeaf } from '../kit/vegetables'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, stamp, YELLOW } from '../paint'

/** Fitz's marrow, which has its own bed, its own fence and its own light. */

/** Its bed with a fence on three sides, 96 by 67. The front is open, so that people can see her. */
export function marrowBed(brush: Brush, x: number, y: number) {
  raisedBed(brush, x + 3, y + 13, 90, 51)
  eggshells(brush, x, y)
  fence(brush, 'picket', x, y + 17, 95)
  for (const side of [x, x + 90])
    fenceDown(brush, 'picket', side, y, 56)
  // The vine goes along behind her, and has got as far as the top of the fence.
  for (const [fromX, fromY, toX, toY] of [[8, 30, 26, 24], [26, 24, 66, 25], [66, 25, 84, 29], [84, 29, 88, 46], [12, 28, 9, 10]] as const) {
    line(brush, PLUM, x + fromX, y + fromY - 1, x + toX, y + toY - 1, 3)
    line(brush, '#5B9A3F', x + fromX, y + fromY, x + toX, y + toY)
  }
  for (const [across, down] of [[5, 21], [19, 18], [68, 19], [78, 24], [77, 37], [3, 5]] as const)
    marrowLeaf(brush, x + across, y + down)
  for (const [across, down] of [[15, 12], [82, 15]] as const)
    blossom(brush, x + across, y + down)
}

/** Along the front, to put the slugs off. */
function eggshells(brush: Brush, x: number, y: number) {
  for (let shell = 0; shell < 13; shell++) {
    const across = x + 10 + shell * 6 + Math.floor(scatter(shell, 0, 271) * 3)
    const down = y + 57 + Math.floor(scatter(shell, 1, 271) * 3)
    box(brush, '#5F3B23', across, down + 1, 3, 1)
    box(brush, shell % 4 === 1 ? '#F0C9A4' : CREAM, across, down, shell % 3 === 0 ? 3 : 2, 1)
  }
}

const BLOSSOM = [
  '..KKK....',
  '.KYyYKK..',
  '.KYYYYYK.',
  'KYYOOYyK.',
  'KyYOOYYK.',
  '.KYYYYK..',
  '..KYyK...',
  '...KK....',
]

/** A marrow's flower, 9 by 8, wide open. */
function blossom(brush: Brush, x: number, y: number) {
  stamp(brush, BLOSSOM, { K: PLUM, Y: YELLOW, y: '#FFE08A', O: '#C4603C' }, x, y)
}

/** How big her picture is, and how long she is herself: as long as a bench, and a good deal rounder. */
const HER = { width: 78, height: 38, long: 74 }

/** The top and the bottom of her, so many pixels along: fat in the middle, round at the ends, and dipped like something heavy. */
function outline(along: number) {
  const fromMiddle = Math.abs(2 * (along + 0.5) / HER.long - 1)
  // Not quite the same at both ends: the end with the stalk is the thin one.
  const half = (12.5 - (along / HER.long) * 1.5) * (1 - fromMiddle ** 5) ** 0.5
  const middle = 16 + 3 * Math.cos(fromMiddle * Math.PI / 2)
  return { top: Math.round(middle - half), bottom: Math.round(middle + half) }
}

/** What she is made of from the top down: dark green, with pale stripes that run the length of her. */
const STRIPES = [
  { to: 0.08, colour: '#7FB455' },
  { to: 0.2, colour: '#6FA648' },
  { to: 0.3, colour: '#B4D678' },
  { to: 0.47, colour: '#5C9140' },
  { to: 0.55, colour: '#A5CC6A' },
  { to: 0.74, colour: '#4F7F36' },
  { to: 0.8, colour: '#86B352' },
  { to: 1, colour: '#3C6329' },
]

function herself(brush: Brush) {
  // Her stalk, with a curl in it.
  outlined(brush, '#5B7F3D', 66, 3, 10, 6)
  outlined(brush, '#5B7F3D', 71, 0, 6, 6)
  box(brush, '#8DB45C', 67, 4, 7, 1)
  for (let along = 0; along < HER.long; along++) {
    const { top, bottom } = outline(along)
    box(brush, PLUM, 1 + along, top - 1, 1, bottom - top + 2)
    for (let y = top; y < bottom; y++) {
      const down = (y - top) / (bottom - top)
      const stripe = STRIPES.find(({ to }) => down < to)!
      const next = STRIPES[STRIPES.indexOf(stripe) + 1] ?? stripe
      // The edges of a stripe are not ruled: here and there it is the next one a pixel early.
      const isRagged = scatter(Math.floor(along / 3), STRIPES.indexOf(stripe), 272) > 0.62 && (y + 1 - top) / (bottom - top) >= stripe.to
      box(brush, isRagged ? next.colour : stripe.colour, 1 + along, y, 1, 1)
    }
  }
  box(brush, PLUM, 0, 13, 1, 11)
  box(brush, PLUM, HER.long + 1, 13, 1, 11)
  // The end the flower fell off.
  box(brush, '#C3DE84', 2, 16, 1, 4)
}

/** Lying on bare boards with a blanket round her, or in her cradle. 78 by 38. */
export function paintMarrowIn(look: 'broken' | 'mended', gleam = 0) {
  return picture(HER.width, HER.height, (brush) => {
    if (look === 'broken') {
      box(brush, PLUM, 3, 28, 71, 10)
      for (const plank of [29, 33]) {
        box(brush, '#C99A5B', 4, plank, 69, 4)
        box(brush, '#E2B07A', 4, plank, 69, 1)
        box(brush, '#8A633A', 4, plank + 3, 69, 1)
      }
      herself(brush)
      blanket(brush)
      return
    }
    herself(brush)
    cradle(brush)
    // A gleam that runs along her, because she has been polished.
    if (gleam > 0) {
      const along = 2 + gleam * 13
      box(brush, '#FFFFFF', along, outline(along).top + 3, 5, 2)
      box(brush, '#E9F7C4', along - 2, outline(along).top + 7, 3, 1)
    }
  })
}

/** Checked, tucked in all the way round, and folded back at the top so that she can breathe. */
function blanket(brush: Brush) {
  const from = 18
  const wide = 40
  for (let across = 0; across < wide; across++) {
    const { top, bottom } = outline(from + across)
    const hem = bottom + 2 + (across % 10 < 5 ? 1 : 0)
    const x = 1 + from + across
    box(brush, PLUM, x, top - 2, 1, hem - top + 3)
    if (across === 0 || across === wide - 1)
      continue
    for (let y = top - 1; y < hem; y++) {
      const isDown = across % 10 < 3
      const isAcross = (y - top + 40) % 10 < 3
      box(brush, isDown && isAcross ? '#8E3B34' : isDown || isAcross ? '#C2473B' : CORAL, x, y, 1, 1)
      if (across % 10 === 6 || (y - top + 40) % 10 === 6)
        box(brush, '#FFD98A', x, y, 1, 1)
    }
    box(brush, across % 8 < 3 ? '#8FA3E8' : CREAM, x, top - 1, 1, 5)
    box(brush, PLUM, x, top + 4, 1, 1)
  }
}

/** Two long coral rails and a row of ribs, bent to the shape of her, so that you can see her lying in it. On two feet. */
function cradle(brush: Brush) {
  for (const foot of [12, 54])
    outlined(brush, '#B23F3A', foot, 30, 12, 8)
  const strip = (along: number, y: number, tall: number, colour: string) => box(brush, colour, 1 + along, y, 1, tall)
  for (let along = 0; along < HER.long; along++) {
    const { bottom } = outline(along)
    // The top rail turns up at the ends, where it holds her in.
    const rail = 19 - Math.round(6 * Math.abs(2 * along / HER.long - 1) ** 4)
    const rib = (along + 3) % 11
    if (rib < 4 && along > 2 && along < HER.long - 2) {
      strip(along, rail, bottom - rail, rib === 0 || rib === 3 ? PLUM : '#B23F3A')
      if (rib === 1)
        strip(along, rail, bottom - rail, CORAL)
    }
    strip(along, rail - 1, 6, PLUM)
    strip(along, rail, 4, CORAL)
    strip(along, rail, 1, '#FF9A86')
    strip(along, bottom - 2, 6, PLUM)
    strip(along, bottom - 1, 4, '#B23F3A')
    strip(along, bottom - 1, 1, CORAL)
  }
  // A knob at each end of the top one.
  for (const x of [0, HER.long - 4])
    outlined(brush, CORAL, x, 11, 7, 8)
}

/** First prize, 15 by 22: its tails move in the wind. */
export function paintRosette(frame: number) {
  return picture(17, 22, (brush) => {
    for (const [x, lean] of [[3, -frame], [9, frame]] as const) {
      line(brush, PLUM, x, 10, x + lean, 20, 5)
      line(brush, '#B23F3A', x + 1, 10, x + 1 + lean, 19, 3)
      box(brush, CORAL, x + 1, 11, 1, 6)
    }
    outlined(brush, CORAL, 1, 1, 15, 13)
    outlined(brush, CORAL, 3, 0, 11, 15)
    box(brush, CORAL, 2, 3, 13, 9)
    for (const [x, y] of [[4, 1], [11, 1], [1, 5], [14, 5], [4, 13], [11, 13]] as const)
      box(brush, '#FF9A86', x, y, 2, 1)
    outlined(brush, YELLOW, 4, 3, 9, 9)
    box(brush, '#FFE08A', 5, 4, 5, 2)
    box(brush, PLUM, 8, 5, 1, 5)
    box(brush, PLUM, 7, 6, 1, 1)
  })
}

/** The cup, 13 by 16. Fitz polished it. */
export function paintCup() {
  return picture(17, 17, (brush) => {
    for (const ear of [0, 12])
      outlined(brush, '#C98622', ear, 2, 5, 6)
    for (const hole of [1, 13])
      box(brush, '#7A4F30', hole + (hole === 1 ? 1 : 0), 4, 2, 2)
    outlined(brush, YELLOW, 3, 0, 11, 9)
    outlined(brush, YELLOW, 5, 7, 7, 4)
    box(brush, YELLOW, 4, 5, 9, 3)
    box(brush, '#FFF3C4', 5, 1, 2, 6)
    box(brush, '#C98622', 11, 1, 2, 7)
    box(brush, PLUM, 7, 10, 3, 3)
    outlined(brush, '#7A4A33', 3, 12, 11, 5)
    box(brush, '#FFE08A', 6, 14, 5, 1)
  })
}

/** Hung on the middle of her fence, 17 by 12. */
export function paintHush() {
  return picture(17, 12, (brush) => {
    outlined(brush, '#FFF3DC', 0, 0, 17, 12)
    box(brush, '#D8C9AC', 1, 10, 15, 1)
    write(brush, 'Shh', 3, 3, '#8E3B34')
  })
}

/** Her night light: a small lamp on a post, 10 by 27. */
export function paintNightLight() {
  return picture(10, 27, (brush) => {
    outlined(brush, '#8A6B4A', 3, 11, 4, 16)
    box(brush, '#A98A66', 4, 12, 1, 14)
    outlined(brush, '#33456E', 0, 2, 10, 3)
    outlined(brush, '#33456E', 3, 0, 4, 3)
    outlined(brush, '#DCE8EE', 1, 4, 8, 8)
    box(brush, '#FFFFFF', 2, 5, 2, 4)
    outlined(brush, '#33456E', 0, 10, 10, 3)
  })
}

/** It alight, for `paintLit`: its own x and feet. */
export function nightLightLit(brush: Brush, x: number, feet: number) {
  box(brush, '#FFE9A8', x + 2, feet - 22, 6, 5)
  box(brush, '#FFFFFF', x + 3, feet - 22, 2, 3)
}
