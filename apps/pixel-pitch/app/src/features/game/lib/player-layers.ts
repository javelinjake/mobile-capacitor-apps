import type { Player, Position, ShirtId } from '@ld/pixel-pitch-core'
import type { Layer } from './compose'
import { HAIR_COLOURS, HAIR_STYLES } from '@ld/pixel-pitch-core'

const GOLD = '#f2c14e'
const SILVER = '#d9dde8'
const WHITE = '#ffffff'
// On the 12×16 sprite the shirt is rows 7 to 10: the collar at the top middle, the cuffs at each sleeve's end, the
// hem along the bottom, a badge on the chest.
const COLLAR = [[5, 7], [6, 7]] as const
const CUFFS = [[1, 9], [10, 9]] as const
const HEM = [[3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10]] as const
const BADGE = [[4, 8]] as const
type Dot = readonly [number, number, string]
const paint = (points: ReadonlyArray<readonly [number, number]>, colour: string): Dot[] => points.map(([x, y]) => [x, y, colour])

/** Each special shirt's trim on the club's own kit: collar, cuffs, hem and badge. The kit's colours stay. */
export const SHIRT_TRIM: Record<ShirtId, readonly Dot[]> = {
  gold: paint(COLLAR, GOLD),
  century: [...paint(COLLAR, GOLD), ...paint(CUFFS, GOLD)],
  goalscorer: [...paint(COLLAR, GOLD), ...paint(CUFFS, SILVER), ...paint(BADGE, GOLD)],
  keeper: [...paint(COLLAR, WHITE), ...paint(CUFFS, GOLD), ...paint(HEM, GOLD)],
  champions: [...paint(COLLAR, GOLD), ...paint(CUFFS, GOLD), ...paint(HEM, SILVER), ...paint(BADGE, GOLD)],
  legend: [...paint(COLLAR, GOLD), ...paint(CUFFS, GOLD), ...paint(HEM, GOLD), ...paint(BADGE, WHITE)],
}

/**
 * Draw order from the asset pack: body, shirt, shorts, socks, boots, hair, then gloves for a keeper. A special
 * shirt's trim goes on the shirt.
 */
export function playerLayers(sprite: Player['sprite'], kit: readonly [string, string], role?: Position, shirt?: ShirtId | null): Layer[] {
  const layers: Layer[] = [
    { path: `players/body/body_skin${sprite.skin + 1}.png` },
    { path: 'players/kit/kit_plain_template.png', kit },
    ...(shirt ? [{ path: '', dots: SHIRT_TRIM[shirt] }] : []),
    { path: 'players/kit/shorts_template.png', kit },
    { path: 'players/kit/socks_template.png', kit },
    { path: 'players/kit/boots.png' },
  ]
  const style = HAIR_STYLES[sprite.hairStyle]
  if (style && style !== 'bald')
    layers.push({ path: `players/hair/hair_${style}_${HAIR_COLOURS[sprite.hairColour]}.png` })
  if (role === 'GK')
    layers.push({ path: 'players/kit/gk_gloves.png' })
  return layers
}
