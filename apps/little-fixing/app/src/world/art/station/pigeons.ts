import type { Brush } from '../paint'
import { box, mirrored, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** A pigeon, 13 by 12, looking right: standing, pecking, or two frames of leaving. */
export function paintPigeon(look: string) {
  const [pose, way] = look.split('/')
  const pigeon = picture(13, 12, (brush) => {
    if (pose === 'up' || pose === 'down')
      flying(brush, pose === 'up')
    else
      onItsFeet(brush, pose === 'pecks')
  })
  return way === 'left' ? mirrored(pigeon) : pigeon
}

const GREY = '#8E95B0'

function onItsFeet(brush: Brush, isPecking: boolean) {
  shade(brush, 2, 10, 9, 2)
  box(brush, '#E0705E', 5, 9, 1, 2)
  box(brush, '#E0705E', 7, 9, 1, 2)
  outlined(brush, GREY, 1, 4, 9, 6)
  box(brush, '#B4BACE', 3, 5, 4, 2)
  box(brush, '#5A5F7E', 3, 7, 5, 1)
  box(brush, PLUM, 0, 5, 2, 2)
  const y = isPecking ? 5 : 1
  const x = isPecking ? 8 : 7
  outlined(brush, '#6B7296', x, y, 5, 5)
  box(brush, '#5FB89A', x + 1, y + 3, 3, 1)
  box(brush, YELLOW, x + 3, y + 1, 1, 1)
}

function flying(brush: Brush, isUp: boolean) {
  outlined(brush, GREY, 2, 5, 8, 4)
  outlined(brush, '#6B7296', 8, 3, 5, 5)
  box(brush, YELLOW, 11, 4, 1, 1)
  box(brush, PLUM, 0, 6, 3, 2)
  outlined(brush, '#B4BACE', 3, isUp ? 0 : 6, 5, 6)
  box(brush, '#5A5F7E', 4, isUp ? 1 : 10, 3, 1)
}
