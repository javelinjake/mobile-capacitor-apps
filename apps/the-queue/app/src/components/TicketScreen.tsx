import type { Ticket as TicketDetails } from '@ld/the-queue-core'
import { Screen, ScreenBody } from './Screen'
import { ShareTicketButton } from './ShareTicketButton'
import { Ticket } from './Ticket'

/** The ticket, stamped or about to be, and what to do with it. */
export function TicketScreen({ ticket, stamp = 'down', onJoin, onBack }: { ticket: TicketDetails, stamp?: 'none' | 'coming-down' | 'down', onJoin: () => void, onBack?: () => void }) {
  const isWaiting = stamp === 'none'
  return (
    <Screen isDark onBack={onBack}>
      <ScreenBody className="basis-auto pb-3 text-white">
        <div className="px-2 pb-12 short:pb-10" style={{ paddingTop: 'max(calc(var(--safe-top) + 1rem), min(3rem, 5.7dvh))' }}><Ticket ticket={ticket} stamp={stamp} /></div>
        {/* It has its place kept, so nothing moves when the stamp comes down. */}
        <div role="status" className={`mt-auto ${isWaiting ? 'invisible' : ''}`}>
          <p className="text-[1.3125rem] font-bold leading-[1.35]">She’s already looking past you.</p>
          <p className="pt-1.5 text-lg font-medium leading-[1.4]">It’s just down there, on the left. You can’t miss it.</p>
        </div>
      </ScreenBody>
      <div className={`flex shrink-0 flex-col gap-3 px-5 pb-4 pt-3 ${isWaiting ? 'invisible' : ''}`}>
        <ShareTicketButton ticket={ticket} />
        <button type="button" className="btn min-h-14.5 bg-dusk text-xl font-extrabold text-white" onClick={onJoin}>Join the back</button>
      </div>
      {/* Room to spare under the buttons, which a long ticket takes first. */}
      <div className="shrink-[1000]" style={{ flexBasis: 'max(0px, calc(9.2dvh - var(--safe-bottom) - 1rem))' }} />
    </Screen>
  )
}
