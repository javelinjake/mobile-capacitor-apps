import type { DriveInput } from '@/lib/input/drive-input'
import { HoldButton } from '@/components/HoldButton'

/**
 * Steering on one side, pedals on the other, each button owning its own touch, so all of them can be held at once.
 * Left-handed play swaps the sides. In a gravity challenge there is no throttle: only the brake, and a plain label.
 */
export function TouchControls({ input, motor, leftHanded }: { input: DriveInput, motor: boolean, leftHanded: boolean }) {
  const steering = (
    <div className="flex gap-3">
      <HoldButton input={input} button="left" source="touch:left" label="Steer left">◀</HoldButton>
      <HoldButton input={input} button="right" source="touch:right" label="Steer right">▶</HoldButton>
    </div>
  )
  const pedals = (
    <div className="flex items-end gap-3">
      {!motor && (
        <div className="panel mb-1 px-3 py-1 text-center text-sm font-display leading-tight">
          Downhill
          <br />
          no motor
        </div>
      )}
      <HoldButton input={input} button="brake" source="touch:brake" label="Brake">Brake</HoldButton>
      {motor && (
        <div className="flex flex-col items-stretch gap-2">
          <HoldButton input={input} button="slide" source="touch:slide" label="Slide" className="hud-slide">Slide</HoldButton>
          <HoldButton input={input} button="throttle" source="touch:throttle" label="Go" className="hud-go">Go</HoldButton>
        </div>
      )}
    </div>
  )
  return (
    // No tap tick here: these are held, and a tick on every release of a steering button is noise.
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3" data-haptics="none" style={{ paddingBottom: 'max(0.75rem, var(--safe-bottom))', paddingLeft: 'max(0.75rem, var(--safe-left))', paddingRight: 'max(0.75rem, var(--safe-right))' }}>
      {leftHanded ? pedals : steering}
      {leftHanded ? steering : pedals}
    </div>
  )
}
