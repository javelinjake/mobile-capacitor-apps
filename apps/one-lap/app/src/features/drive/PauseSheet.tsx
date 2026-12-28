import { BottomSheet } from '@ld/mobile-ui'

export function PauseSheet({ open, onCarryOn, onRestart, onLeave, leaveLabel }: { open: boolean, onCarryOn: () => void, onRestart: () => void, onLeave: () => void, leaveLabel: string }) {
  return (
    <BottomSheet open={open} title="Paused" onClose={onCarryOn}>
      <div className="flex flex-col gap-2.5">
        <button type="button" className="btn btn-primary btn-go" data-autofocus onClick={onCarryOn}>Carry on</button>
        <div className="flex gap-2.5">
          <button type="button" className="btn btn-side" onClick={onRestart}>Start again</button>
          <button type="button" className="btn btn-side" onClick={onLeave}>{leaveLabel}</button>
        </div>
      </div>
    </BottomSheet>
  )
}
