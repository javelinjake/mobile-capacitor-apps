import type { Motion, Side } from '@ld/any-other-business-core'

interface VoteButtonsProps {
  motion: Motion
  isWelcome: boolean
  onVote: (side: Side) => void
  /** A button is being held down: show which meters it would move, as dragging does. Undefined once it isn’t. */
  onPeek: (side: Side | undefined) => void
}

const LOOKS: Record<Side, string> = { no: 'bg-white', yes: 'btn-primary' }
const HEADINGS: Record<Side, string> = { no: 'Reject', yes: 'Approve' }

/** Reject on the left and Approve on the right, the same ways as the card. They always work, dragging or not. */
export function VoteButtons({ motion, isWelcome, onVote, onPeek }: VoteButtonsProps) {
  return (
    <div className="relative grid shrink-0 grid-cols-2 gap-3.5 px-[1.125rem]">
      {(['no', 'yes'] as const).map(side => (
        <button
          key={side}
          type="button"
          className={`btn h-auto min-h-[5.75rem] flex-col flex-nowrap items-start justify-center gap-0.5 whitespace-normal px-4 py-2.5 text-left text-ink short:min-h-[4.5rem] ${LOOKS[side]}`}
          onPointerDown={() => onPeek(side)}
          onPointerUp={() => onPeek(undefined)}
          onPointerLeave={() => onPeek(undefined)}
          onPointerCancel={() => onPeek(undefined)}
          onClick={() => onVote(side)}
        >
          <span className="text-[1.3125rem] font-extrabold leading-tight">{isWelcome ? 'Accept' : HEADINGS[side]}</span>
          <span className="text-base font-medium leading-tight">{motion[side].label}</span>
        </button>
      ))}
    </div>
  )
}
