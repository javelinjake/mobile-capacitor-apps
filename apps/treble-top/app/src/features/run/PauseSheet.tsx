import { BottomSheet } from '@ld/mobile-ui'
import { ThrowChoice } from '@/components/ThrowChoice'

/** A stop for breath. Nothing is lost by leaving: every dart is already written down. */
export function PauseSheet({ isOpen, onClose, onLeave }: { isOpen: boolean, onClose: () => void, onLeave: () => void }) {
  return (
    <BottomSheet open={isOpen} title="Paused" onClose={onClose}>
      <div className="mx-auto flex max-w-md flex-col gap-4 pb-1">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-lg font-bold">Throw</p>
            <p className="text-base">Tap swaps the flick for a moving bar</p>
          </div>
          <div className="w-40 shrink-0"><ThrowChoice /></div>
        </div>
        <button type="button" className="btn btn-primary btn-main w-full" onClick={onClose}>Carry on</button>
        <button type="button" className="btn btn-ghost btn-words w-full" onClick={onLeave}>Stop for now. It’ll keep your place.</button>
      </div>
    </BottomSheet>
  )
}
