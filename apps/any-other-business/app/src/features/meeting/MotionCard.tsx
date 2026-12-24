import type { Motion, Side } from '@ld/any-other-business-core'
import type { ComponentProps, CSSProperties } from 'react'
import { regular, WELCOME } from '@ld/any-other-business-core'
import { memo } from 'react'
import { Portrait } from '@/components/birds/Portrait'
import { Stamp } from '@/components/Stamp'

const STAMPS: Record<Side, { words: string, place: string }> = {
  yes: { words: 'Approved', place: 'left-3' },
  no: { words: 'Rejected', place: 'right-3' },
}

/** Drawn once per motion, not once per move of the finger. */
const Picture = memo(Portrait)

interface MotionCardProps extends Pick<ComponentProps<'article'>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'> {
  motion: Motion
  isLargePrint: boolean
  /** How far it has been dragged, in pixels. */
  distance?: number
  isHeld?: boolean
  /** Which way it is leaning or went, and so what the stamp says. */
  side?: Side
  /** How solid the stamp is, from 0 to 1. */
  stamp?: number
  /** It has been voted on, and is on its way out. */
  isGone?: boolean
}

/** Somebody asking for something. Drawn only: the meeting says the same in words for a screen reader. */
export function MotionCard({ motion, isLargePrint, distance = 0, isHeld = false, side, stamp = 0, isGone = false, ...handlers }: MotionCardProps) {
  const { name, role } = regular(motion.regular)
  // Both answers to the welcome take the job.
  const verdict = side && (motion.id === WELCOME ? 'Accepted' : STAMPS[side].words)
  return (
    <article
      {...handlers}
      aria-hidden="true"
      data-testid={isGone ? 'gone-card' : 'motion-card'}
      data-motion={motion.id}
      data-held={isHeld || undefined}
      data-gone={isGone ? side : undefined}
      data-arriving={!isGone || undefined}
      className="motion-card absolute inset-x-0 mx-auto flex h-full max-h-[27.375rem] w-full max-w-[19.5rem] select-none flex-col rounded-[1.125rem] bg-paper text-ink sheet-edge"
      style={{ '--drag': distance, '--stamp': stamp } as CSSProperties}
    >
      {/* The words get the room they need first. The picture has what’s left, up to its full size. */}
      <div className="max-h-64 min-h-12 grow-[99] basis-0 overflow-hidden rounded-t-[1.125rem] bg-sky">
        <Picture id={motion.regular} className="h-full w-full" />
      </div>
      <div className="min-h-0 grow overflow-y-auto px-[1.125rem] pb-5 pt-3.5 short:pb-4 short:pt-2.5">
        <p className="text-base font-semibold leading-snug text-pencil">{`${name}, ${role}`}</p>
        <p className={`mt-1.5 font-display leading-[1.34] ${isLargePrint ? 'text-[1.625rem]' : 'text-xl short:text-lg short:leading-[1.3]'}`}>{motion.text}</p>
      </div>
      {side && verdict ? <Stamp className={`vote-stamp absolute -bottom-6 ${STAMPS[side].place}`}>{verdict}</Stamp> : null}
    </article>
  )
}
