import type { ChallengeDefinition, ProgressRecord } from '@ld/brick-car-core'
import { formatPrimary } from '@ld/brick-car-core'
import { challengePicture } from '@/lib/challenge-pictures'
import { ENVIRONMENTS } from '@/lib/environments'

const KIND_LABEL: Record<ChallengeDefinition['kind'], string> = { race: 'Race', jump: 'Jump', crash: 'Crash', speed: 'Speed', skill: 'Skill', free: 'Free drive' }

interface ChallengeCardProps {
  challenge: ChallengeDefinition
  progress?: ProgressRecord
  selected: boolean
  onSelect: () => void
}

/** One challenge: a picture of it, where it is, what to do, and the player's best so far. */
export function ChallengeCard({ challenge, progress, selected, onSelect }: ChallengeCardProps) {
  const picture = challengePicture(challenge.id)
  const place = ENVIRONMENTS[challenge.environmentId]!.name
  const free = challenge.rule === 'free'
  const badge = progress?.great ? { mark: '★', says: 'Great run earned' } : progress?.finished ? { mark: '✓', says: 'Finished' } : null
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      // The same size whatever is in it, so the row does not jump when the best results arrive.
      className={`panel flex h-full w-52 shrink-0 flex-col overflow-hidden !p-0 text-left ${selected ? '!border-accent !shadow-[0_0_0_3px_rgba(255,210,31,0.4)]' : ''}`}
    >
      <span className="relative block min-h-0 w-full flex-1 basis-24 overflow-hidden bg-base-300">
        {picture && <img src={picture} alt="" className="absolute inset-0 size-full object-cover" draggable={false} />}
        <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[0.7rem] font-extrabold text-white">{free ? place : `${KIND_LABEL[challenge.kind]} · ${place}`}</span>
        {badge && <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-accent font-display text-base text-accent-content" role="img" aria-label={badge.says}>{badge.mark}</span>}
      </span>
      <span className="flex flex-col gap-0.5 px-2.5 py-1.5">
        <span className="truncate font-display text-base leading-tight">{free ? place : challenge.name}</span>
        <span className="line-clamp-2 min-h-[2lh] text-xs leading-tight font-semibold opacity-90">{challenge.objective}</span>
        {!free && <span className="text-xs font-extrabold text-accent">{progress?.bestValue === null || progress?.bestValue === undefined ? 'Not tried yet' : `Best ${formatPrimary(challenge.primary, progress.bestValue)}`}</span>}
      </span>
    </button>
  )
}
