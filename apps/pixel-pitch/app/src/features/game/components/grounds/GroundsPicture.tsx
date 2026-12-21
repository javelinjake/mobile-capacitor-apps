import type { GameConfig, GroundsState } from '@ld/pixel-pitch-core'
import type { ArtRect } from '../../lib/grounds-art'
import { openBuildings } from '@ld/pixel-pitch-core'
import { GROUND_Y, lockedRects, PLOT_H, PLOT_W, plotRects, scaffoldRects } from '../../lib/grounds-art'

const Rects = ({ rects }: { rects: readonly ArtRect[] }) => rects.map(rect => <rect key={rect.key} x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill={rect.fill} />)

/**
 * The club's buildings, side on, a plot each: built ones by their level, a site with scaffolding while one goes up,
 * bare earth where a plot is open and nothing built, and a fence where it is not open yet.
 */
export function GroundsPicture({ grounds, tier, config, kit, scale = 6 }: { grounds: GroundsState, tier: number, config: Pick<GameConfig, 'grounds'>, kit: readonly [string, string], scale?: number }) {
  const buildings = openBuildings(config)
  const W = Math.max(1, buildings.length) * PLOT_W
  const label = buildings.map(building => `${building.name} ${tier < building.unlockTier ? 'not open yet' : `level ${grounds.levels[building.id] ?? 0}`}`).join(', ')
  return (
    <svg viewBox={`0 0 ${W} ${PLOT_H}`} width={W * scale} height={PLOT_H * scale} shapeRendering="crispEdges" className="block h-auto max-w-full" role="img" aria-label={`Your grounds: ${label}`}>
      <rect width={W} height={GROUND_Y} fill="#1b1f3b" />
      <rect y={GROUND_Y} width={W} height={PLOT_H - GROUND_Y} fill="#2f7a37" />
      {buildings.map((building, index) => {
        const level = grounds.levels[building.id] ?? 0
        const going = grounds.build?.kind === 'ground' && grounds.build.id === building.id ? grounds.build.level : null
        return (
          <g key={building.id} transform={`translate(${index * PLOT_W} 0)`}>
            {tier < building.unlockTier
              ? <Rects rects={lockedRects()} />
              : (
                  <>
                    <Rects rects={plotRects(building.id, level, kit)} />
                    {going !== null ? <Rects rects={scaffoldRects(going)} /> : null}
                  </>
                )}
          </g>
        )
      })}
    </svg>
  )
}
