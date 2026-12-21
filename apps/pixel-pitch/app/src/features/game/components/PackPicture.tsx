import type { GameConfig, PackSource } from '@ld/pixel-pitch-core'
import type { CSSProperties } from 'react'
import { art } from '../lib/art'
import { packArt, packLabel } from '../lib/packs'

/** Where the league goes on a pack, in the picture's own pixels (40 × 52, or 40 × 42 for the part below the tear). */
const LABEL = { x: 5, y: 37 }
const HEIGHT = { full: 52, bottom: 42 }

/**
 * A pack's picture, whole or the part below the tear, `scale` times its 40-pixel width, with the level's short name
 * (P3, F1, S5, G) written where a league goes, so the packs follow the names in the config.
 */
export function PackPicture({ tier, source = 'shelf', config, scale, part = 'full', className = '', style }: {
  tier: number
  source?: PackSource
  config: Pick<GameConfig, 'league'>
  scale: number
  part?: 'full' | 'bottom'
  className?: string
  style?: CSSProperties
}) {
  const path = packArt(tier, source, config)
  const label = packLabel(tier, source, config)
  const height = HEIGHT[part]
  const top = part === 'bottom' ? LABEL.y - 10 : LABEL.y
  return (
    // Positioned for the label, unless the caller places it (the torn-open pack pins its body to the bottom): two
    // position classes on one element would leave it to the stylesheet's order which one wins.
    <span className={`${/\b(?:absolute|fixed)\b/.test(className) ? '' : 'relative '}block shrink-0 ${className}`} style={{ width: 40 * scale, height: height * scale, ...style }}>
      <img src={art(part === 'bottom' ? path.replace('.png', '_bottom.png') : path)} alt="" className="pixel block h-full w-full" />
      {label
        ? (
            <span
              className="absolute font-display leading-none text-white"
              style={{ left: LABEL.x * scale, top: top * scale, fontSize: 7 * scale, textShadow: `${scale / 2}px ${scale / 2}px 0 #10122a` }}
              aria-hidden="true"
            >
              {label}
            </span>
          )
        : null}
    </span>
  )
}
