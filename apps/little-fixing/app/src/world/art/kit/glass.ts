import type { Brush } from '../paint'
import type { Area } from './looks'
import { box } from '../paint'
import { dressNow, SNOW } from './months'
import { sprinkle, within } from './shapes'

/** The weather, seen from the right side of a window. */
export function onTheGlass(brush: Brush, { x, y, width, height }: Area, isNight = false) {
  const { weather } = dressNow()
  if (weather === 'dry' || weather === 'wind')
    return
  within(brush, x, y, width, height, () => {
    if (weather === 'fog')
      return box(brush, isNight ? 'rgba(150, 158, 206, 0.35)' : 'rgba(226, 233, 238, 0.66)', x, y, width, height)
    box(brush, isNight ? 'rgba(20, 24, 70, 0.3)' : 'rgba(120, 138, 166, 0.3)', x, y, width, height)
    if (weather === 'rain')
      return sprinkle(x, y, width, height, { every: 5, chance: 0.8, salt: 951 }, (left, top) => drop(brush, left, top, isNight))
    sprinkle(x, y, width, height, { every: 5, chance: 0.75, salt: 953 }, (left, top) => box(brush, isNight ? '#C9CBF0' : '#FFFFFF', left, top, 1, 1))
    box(brush, isNight ? '#8C93CC' : SNOW.top, x, y + height - 2, width, 1)
    box(brush, isNight ? '#6E76B4' : SNOW.shade, x, y + height - 1, width, 1)
  })
}

function drop(brush: Brush, x: number, y: number, isNight: boolean) {
  const colour = isNight ? 'rgba(150, 160, 220, 0.8)' : 'rgba(240, 248, 253, 0.9)'
  box(brush, colour, x, y, 1, 2)
  box(brush, colour, x + 1, y + 2, 1, 2)
}
