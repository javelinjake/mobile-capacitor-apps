import type { Building, GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { leagueName } from '@ld/pixel-pitch-core'
import { useState } from 'react'
import { ICONS, PixelIcon } from '@/components/layout/GameChrome'
import { groundEffectText, unlockDistance } from '../../lib/grounds'

/**
 * A building whose plot is not open yet: greyed, with a lock, and a tap opens a sheet saying what it will do, level by
 * level, and when it opens (the league, and how far off that is).
 */
export function LockedBuilding({ building, game, config }: { building: Building, game: GameResponse, config: GameConfig }) {
  const [open, setOpen] = useState(false)
  const opens = leagueName(building.unlockTier, config)
  const distance = unlockDistance(building, game.club.state.league, config)
  return (
    <>
      <button
        type="button"
        className="flex min-h-11 w-full items-center gap-3 bg-base-100 p-3 text-left opacity-60 shadow-[inset_0_0_0_2px_var(--color-slate)]"
        aria-label={`${building.name}, locked. Opens in ${opens}.`}
        onClick={() => setOpen(true)}
      >
        <span className="text-muted"><PixelIcon d={ICONS.lock.d} viewBox={ICONS.lock.viewBox} size={20} /></span>
        <span className="flex flex-1 flex-col">
          <span className="font-bold">{building.name}</span>
          <span className="text-sm text-muted">{`Opens in ${opens}`}</span>
        </span>
      </button>
      <BottomSheet open={open} title={building.name} onClose={() => setOpen(false)}>
        <div className="flex flex-col gap-3">
          <p>{building.blurb}</p>
          <ol className="flex flex-col gap-1 text-sm">
            {building.levels.map((level, index) => ({ no: index + 1, text: groundEffectText(building.id, level, config) })).map(row => (
              <li key={row.no}>{`Level ${row.no}: ${row.text}`}</li>
            ))}
          </ol>
          <p className="font-bold">{`Opens in ${opens}.`}</p>
          {distance ? <p className="text-sm text-muted">{distance}</p> : null}
          <button type="button" className="btn btn-primary min-h-11" onClick={() => setOpen(false)}>Got it</button>
        </div>
      </BottomSheet>
    </>
  )
}
