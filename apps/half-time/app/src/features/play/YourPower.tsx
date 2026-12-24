import type { Power } from '@/components/pictures/PowerPicture'
import { useDialogFocus } from '@ld/react-utils'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { PowerPicture } from '@/components/pictures/PowerPicture'
import { TitleBar } from '@/components/Screen'

const MOST = 5

/** Speed and cost are out of five. Nobody steers the last two, so they have no speed. */
const KINDS: { power: Power, name: string, line: string, speed: number, cost: number }[] = [
  { power: 'gas', name: 'Gas', line: 'Slow to turn. Start before you need it.', speed: 2, cost: 2 },
  { power: 'hydro', name: 'Hydro', line: 'Hold to release. The tank runs dry.', speed: 5, cost: 1 },
  { power: 'imports', name: 'Imports', line: 'Six seconds late, and dear.', speed: 3, cost: 5 },
  { power: 'wind', name: 'Wind', line: 'Free, and does as it likes.', speed: 0, cost: 0 },
  { power: 'nuclear', name: 'Nuclear', line: 'Always on. Never argues.', speed: 0, cost: 1 },
]

function Meter({ name, value }: { name: string, value: number }) {
  return (
    <div className="grid grid-cols-[3.25rem_1fr] items-center gap-2 text-[0.9375rem]">
      <span>{name}</span>
      <span role="img" aria-label={`${value} out of ${MOST}`} className="flex gap-1">
        {Array.from({ length: MOST }, (_, index) => <span key={index} className={`h-[9px] flex-1 rounded-full ${index < value ? 'bg-night' : 'bg-bar'}`} />)}
      </span>
    </div>
  )
}

/** The five kinds of power on one page, over a paused day. */
export function YourPower({ onClose }: { onClose: () => void }) {
  const page = useRef<HTMLDivElement>(null)
  useDialogFocus(true, page, onClose)
  return createPortal(
    <div ref={page} role="dialog" aria-modal="true" aria-label="Your power" tabIndex={-1} className="fixed inset-0 z-40 flex flex-col bg-mint text-night outline-none">
      <div className="mx-auto flex min-h-0 w-full max-w-[34rem] flex-1 flex-col">
        <TitleBar title="Your power" onBack={onClose} />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-[1.125rem] pt-3" style={{ paddingBottom: 'calc(1.25rem + var(--safe-bottom))' }}>
          <ul className="flex flex-col gap-2.5">
            {KINDS.map(({ power, name, line, speed, cost }) => (
              <li key={power} className="flex min-h-[8.125rem] items-center gap-3.5 rounded-[1.25rem] bg-white px-3.5 py-3">
                <PowerPicture power={power} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h2 className="text-lg font-extrabold leading-tight">{name}</h2>
                  <p className="mb-0.5 text-[0.9375rem] leading-tight">{line}</p>
                  <Meter name="Speed" value={speed} />
                  <Meter name="Cost" value={cost} />
                </div>
              </li>
            ))}
          </ul>
          <p className="pt-6 text-center text-base">You can only steer the first three</p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
