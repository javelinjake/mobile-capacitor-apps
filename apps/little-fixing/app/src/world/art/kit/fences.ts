import type { Brush } from '../paint'
import { box, CREAM, outlined, picture, PLUM } from '../paint'
import { pick, stones } from './shapes'
import { snowAlong } from './snow'

/**
 * Fences, railings and low walls. Every kind goes across (`fence`, a sprite with `paintFence`) and away from you (`fenceDown`,
 * `paintFenceDown`), and they join: start both at the same x and their posts are the same post.
 */

/** Cream palings from the garden, a farm’s post and rail, and the allotments’ old boards. Then the seafront’s white rail, iron railings, and low walls. */
export type FenceKind = 'picket' | 'rails' | 'boards' | 'seafront' | 'iron' | 'stone wall' | 'brick wall'

/** How tall each stands, and how wide it is seen end on. */
export const FENCES: Record<FenceKind, { tall: number, thick: number }> = {
  'picket': { tall: 17, thick: 5 },
  'rails': { tall: 16, thick: 5 },
  'boards': { tall: 20, thick: 5 },
  'seafront': { tall: 16, thick: 5 },
  'iron': { tall: 20, thick: 5 },
  'stone wall': { tall: 15, thick: 9 },
  'brick wall': { tall: 15, thick: 9 },
}

/** Across, any width, its feet at `feet`. */
export function fence(brush: Brush, kind: FenceKind, x: number, feet: number, width: number) {
  const top = feet - FENCES[kind].tall
  if (kind === 'picket')
    pickets(brush, x, top, width)
  else if (kind === 'rails')
    postAndRail(brush, x, top, width)
  else if (kind === 'boards')
    oldBoards(brush, x, top, width)
  else if (kind === 'seafront')
    seafront(brush, x, top, width)
  else if (kind === 'iron')
    iron(brush, x, top, width)
  else
    lowWall(brush, x, top, width, kind)
  if (kind === 'rails')
    snowAlong(brush, x, top + 4, width, 1)
  else if (kind.endsWith('wall'))
    snowAlong(brush, x + 1, top + 1, width - 2, 3)
}

/** The garden’s own: palings 5 apart on two rails. */
function pickets(brush: Brush, x: number, y: number, width: number) {
  for (const rail of [5, 11]) {
    box(brush, PLUM, x, y + rail, width, 4)
    box(brush, '#C9B78E', x, y + rail + 1, width, 2)
  }
  for (let left = x; left + 5 <= x + width + 1; left += 5) {
    box(brush, PLUM, left + 1, y, 3, 1)
    box(brush, PLUM, left, y + 1, 5, 16)
    box(brush, CREAM, left + 1, y + 1, 3, 15)
    box(brush, '#C9B78E', left + 4, y + 2, 1, 14)
  }
}

function post(brush: Brush, x: number, y: number, tall: number, colour: string, light: string, dark: string) {
  outlined(brush, colour, x, y, 5, tall)
  box(brush, light, x + 1, y + 1, 3, 1)
  box(brush, dark, x + 3, y + 2, 1, tall - 3)
}

/** Posts at both ends and every 24 or so between. */
function posts(x: number, width: number, put: (x: number) => void, about = 24) {
  const gaps = Math.max(1, Math.round((width - 5) / about))
  for (let index = 0; index <= gaps; index++)
    put(Math.round(x + (width - 5) * index / gaps))
}

function postAndRail(brush: Brush, x: number, y: number, width: number) {
  for (const rail of [3, 9]) {
    box(brush, PLUM, x, y + rail, width, 4)
    box(brush, '#C99A5B', x, y + rail + 1, width, 1)
    box(brush, '#A2784A', x, y + rail + 2, width, 1)
  }
  posts(x, width, left => post(brush, left, y, 16, '#A2784A', '#D6B27C', '#7A5531'))
}

/** All widths and heights, and one painted green because that was the paint there was. */
function oldBoards(brush: Brush, x: number, y: number, width: number) {
  const woods = [['#A2784A', '#C99A5B'], ['#8A6B4A', '#A98A66'], ['#B98F5A', '#D6B27C'], ['#6F9A8C', '#93BDAE'], ['#96754E', '#B98F5A']] as const
  let left = x
  for (let board = 0; left < x + width - 1; board++) {
    const wide = Math.min(x + width - left, pick([6, 7, 8, 7], board, x, 241) + 1)
    const down = pick([0, 1, 1, 2, 3], board, x, 242)
    const [face, light] = pick(woods, board, x, 243)
    if (wide > 2) {
      outlined(brush, face, left, y + down, wide, 20 - down)
      box(brush, light, left + 1, y + down + 1, 1, 17 - down)
      box(brush, PLUM, left + Math.floor(wide / 2), y + 6, 1, 1)
      box(brush, PLUM, left + Math.floor(wide / 2), y + 14, 1, 1)
    }
    left += wide - 1
  }
}

/** The rail along the beach and round the pier, posts 8 apart: a multiple of 8 and five more ends on a post, and any other width ends on two close together. */
function seafront(brush: Brush, x: number, y: number, width: number) {
  for (const rail of [1, 8]) {
    box(brush, PLUM, x, y + rail - 1, width, 5)
    box(brush, CREAM, x, y + rail, width, 2)
    box(brush, '#B9C9D6', x, y + rail + 2, width, 1)
  }
  const white = (left: number) => {
    box(brush, PLUM, left, y, 5, 16)
    box(brush, CREAM, left + 1, y, 3, 15)
    box(brush, '#B9C9D6', left + 3, y + 1, 1, 14)
  }
  for (let left = x; left + 5 <= x + width; left += 8)
    white(left)
  white(x + width - 5)
}

/** Thin bars between posts with a ball on top. You can see through it. */
function iron(brush: Brush, x: number, y: number, width: number) {
  for (let bar = x + 2; bar < x + width - 1; bar += 4) {
    box(brush, '#33456E', bar, y + 4, 1, 14)
    box(brush, '#6F8FCB', bar, y + 3, 1, 1)
  }
  for (const rail of [6, 16]) {
    box(brush, PLUM, x, y + rail + 1, width, 1)
    box(brush, '#4F6FA8', x, y + rail, width, 1)
  }
  posts(x, width, (left) => {
    outlined(brush, '#33456E', left, y + 3, 5, 17)
    box(brush, '#4F6FA8', left + 1, y + 4, 1, 15)
    outlined(brush, '#4F6FA8', left, y, 5, 5)
    box(brush, '#8FAEDC', left + 1, y + 1, 1, 1)
  }, 32)
}

function wallTones(kind: FenceKind) {
  return kind === 'brick wall'
    ? { gap: '#A9543D', faces: ['#C46A50', '#C46A50', '#CB7359'], top: '#D9CFC0', light: '#EFE7DB', dark: '#A89C8C' }
    : { gap: '#8C8294', faces: ['#A9A0B0', '#A9A0B0', '#B3AAB9', '#A096A8'], top: '#CAC1CC', light: '#E2DBE4', dark: '#978DA0' }
}

function lowWall(brush: Brush, x: number, y: number, width: number, kind: FenceKind) {
  const { gap, faces, top, light, dark } = wallTones(kind)
  box(brush, PLUM, x, y + 1, width, 14)
  stones(brush, x + 1, y + 6, width - 2, 8, kind === 'brick wall' ? { width: 8, height: 4 } : { width: 12, height: 5 }, { gap, faces }, 247)
  outlined(brush, top, x, y, width, 7)
  box(brush, light, x + 1, y + 1, width - 2, 1)
  box(brush, dark, x + 1, y + 5, width - 2, 1)
  for (let joint = x + 14; joint < x + width - 4; joint += 16)
    box(brush, dark, joint, y + 1, 1, 5)
}

/** Going away from you, from y to the feet of its near end. `height` is all of it, so it reaches from one row of tiles to another. */
export function fenceDown(brush: Brush, kind: FenceKind, x: number, y: number, height: number) {
  const { tall, thick } = FENCES[kind]
  if (kind === 'stone wall' || kind === 'brick wall') {
    const { gap, faces, top, light, dark } = wallTones(kind)
    box(brush, PLUM, x, y + 1, thick, height - 1)
    box(brush, top, x + 1, y + 1, thick - 2, height - 10)
    box(brush, light, x + 1, y + 1, 1, height - 10)
    box(brush, dark, x + thick - 2, y + 1, 1, height - 10)
    for (let joint = y + 12; joint < y + height - 14; joint += 14)
      box(brush, dark, x + 1, joint, thick - 2, 1)
    box(brush, PLUM, x + 1, y, thick - 2, 1)
    stones(brush, x + 1, y + height - 9, thick - 2, 8, { width: 5, height: 4 }, { gap, faces }, 247)
    return
  }
  const [face, light, dark] = kind === 'iron' ? ['#33456E', '#6F8FCB', '#33456E'] : kind === 'picket' || kind === 'seafront' ? [CREAM, '#FFFFFF', kind === 'picket' ? '#C9B78E' : '#B9C9D6'] : ['#A2784A', '#D6B27C', '#7A5531']
  // The rail along the top, then the posts, each in front of the one behind it.
  box(brush, PLUM, x + 1, y + 3, 3, height - tall + 3)
  box(brush, dark, x + 2, y + 3, 1, height - tall + 3)
  const apart = kind === 'picket' || kind === 'boards' ? 5 : 8
  const reach = height - tall
  const count = Math.max(1, Math.round(reach / apart))
  for (let index = 0; index <= count; index++) {
    const top = Math.round(y + reach * index / count)
    post(brush, x, top, tall, face, light, dark)
    if (kind === 'iron' && (index % 4 === 0 || index === count)) {
      outlined(brush, '#4F6FA8', x, top, 5, 5)
      box(brush, '#8FAEDC', x + 1, top + 1, 1, 1)
    }
  }
}

/** A fence as a sprite, so somebody can stand behind it. */
export const paintFence = (kind: FenceKind, width: number) => picture(width, FENCES[kind].tall, brush => fence(brush, kind, 0, FENCES[kind].tall, width))
export const paintFenceDown = (kind: FenceKind, height: number) => picture(FENCES[kind].thick, height, brush => fenceDown(brush, kind, 0, 0, height))
