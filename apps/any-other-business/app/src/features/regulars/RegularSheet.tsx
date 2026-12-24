import type { Regular, Save } from '@ld/any-other-business-core'
import { MOTIONS } from '@ld/any-other-business-core'
import { BottomSheet } from '@ld/mobile-ui'
import { Portrait } from '@/components/birds/Portrait'
import { capitalised, counted } from '@/lib/words'

interface RegularSheetProps {
  /** Nobody, and the sheet is closed. */
  regular?: Regular
  lastSeen: Save['lastSeen']
  onClose: () => void
}

/** One regular, and every motion they’ve brought you in any term. */
export function RegularSheet({ regular, lastSeen, onClose }: RegularSheetProps) {
  const theirs = MOTIONS.filter(motion => motion.regular === regular?.id)
  const brought = theirs.filter(motion => motion.id in lastSeen)

  return (
    <BottomSheet open={regular !== undefined} title={regular?.name ?? ''} onClose={onClose}>
      {regular
        ? (
            <div className="text-ink">
              <div className="flex items-center gap-4">
                <Portrait id={regular.id} className="h-24 w-28 shrink-0 rounded-[0.875rem] bg-sky" />
                <dl className="min-w-0 text-base leading-snug">
                  <dt className="sr-only">Job</dt>
                  <dd className="font-semibold">{capitalised(regular.role)}</dd>
                  <dt className="mt-1.5 text-sm text-pencil">Wants</dt>
                  <dd>{regular.wants}</dd>
                </dl>
              </div>
              <h3 className="mb-1 mt-4 text-base font-bold">{`Has brought you ${counted(brought.length, 'motion')}, of ${theirs.length}`}</h3>
              <ul>
                {brought.map(motion => <li key={motion.id} className="ruled py-2 font-display text-base leading-tight last:border-0">{motion.title}</li>)}
              </ul>
            </div>
          )
        : null}
    </BottomSheet>
  )
}
