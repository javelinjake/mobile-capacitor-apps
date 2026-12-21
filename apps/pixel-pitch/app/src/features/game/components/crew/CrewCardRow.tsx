import type { CrewCard } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { formatNumber } from '@ld/utils/number/format-number'
import { JOIN_MODE_LABEL } from '../../lib/crew-words'
import { useGameConfig } from '../../queries/use-game'
import { Crest } from '../sprites'

/** A crew as anyone sees it: crest, name, motto, how full, how strong, and how it takes new members. */
export function CrewCardRow({ crew, action }: { crew: CrewCard, action?: ReactNode }) {
  const { crews } = useGameConfig()
  return (
    <div className="flex items-center gap-3 bg-base-100 px-3 py-2 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label={`${crew.name}: ${crew.members} of ${crews.maxMembers} members, strength ${formatNumber(crew.strength, { decimals: 1 })}, ${JOIN_MODE_LABEL[crew.joinMode]}`}>
      <Crest crest={crew.crest} kit={[crew.kitPrimary, crew.kitSecondary]} scale={2} />
      <div className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate font-bold">{crew.name}</span>
        {crew.motto ? <span className="truncate text-sm text-muted">{crew.motto}</span> : null}
        <span className="text-sm text-muted tabular-nums">{`${crew.members}/${crews.maxMembers} · strength ${formatNumber(crew.strength, { decimals: 1 })} · ${JOIN_MODE_LABEL[crew.joinMode]}`}</span>
      </div>
      {action}
    </div>
  )
}
