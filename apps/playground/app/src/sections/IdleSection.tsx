import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight } from '@ld/mobile-ui'
import { createRenderLoop, QUALITY_TIERS } from '@ld/game'
import { BottomTabBar, DockedSheet, SegmentedControl } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { formatCompact } from '@ld/utils/number/format-number'
import { useEffect, useRef, useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'

const COMPACT = [999, 1150, 12_345, 123_456, 999_999, 1_234_567, 98_765_432_109]

function Tab({ glyph }: { glyph: string }) {
  return <span className="font-mono text-base leading-none">{glyph}</span>
}

/** A spinning bar drawn by `createRenderLoop`, so the tiers and the frame-rate readout can be seen. */
function RenderLoopDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tier, setTier] = useState<QualityTier>('standard')
  const [fps, setFps] = useState(0)
  const loopRef = useRef<ReturnType<typeof createRenderLoop> | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context)
      return
    const colour = getComputedStyle(canvas).color
    const loop = createRenderLoop({
      tier: 'standard',
      render: ({ now }) => {
        context.clearRect(0, 0, canvas.width, canvas.height)
        context.save()
        context.translate(canvas.width / 2, canvas.height / 2)
        context.rotate(now / 600)
        context.fillStyle = colour
        context.fillRect(-40, -4, 80, 8)
        context.restore()
      },
      onStepDown: next => setTier(next),
    })
    loopRef.current = loop
    loop.start()
    const readout = setInterval(() => setFps(Math.round(loop.fps())), 1000)
    return () => {
      clearInterval(readout)
      loop.stop()
    }
  }, [])

  return (
    <div className="flex flex-col gap-2">
      <SegmentedControl
        label="Quality"
        options={QUALITY_TIERS.map(value => ({ value, label: value }))}
        value={tier}
        onChange={(value) => {
          setTier(value as QualityTier)
          loopRef.current?.setTier(value as QualityTier)
        }}
      />
      <div className="flex items-center gap-3">
        <canvas ref={canvasRef} width={120} height={120} className="border-2 border-base-300 text-primary" />
        <button type="button" className="btn btn-sm" onClick={() => loopRef.current?.invalidate()}>Draw once</button>
        <span className="ld-tabular text-sm">{tier === 'still' ? 'Draws when asked' : `${fps} fps`}</span>
      </div>
    </div>
  )
}

export function IdleSection() {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [height, setHeight] = useState<DockedSheetHeight>('half')

  return (
    <PackageSection id="idle" title="Idle games">
      <Sample name="DockedSheet" note="@ld/mobile-ui. Over a live game: no backdrop, the top stays in view. Tap or drag the handle, Close or Escape.">
        <div className="relative h-96 overflow-hidden border-2 border-base-300 bg-base-200">
          <div className="flex h-1/2 items-center justify-center text-sm text-base-content/70">The game keeps running here</div>
          {open
            ? (
                <DockedSheet title="Garage" height={height} onHeightChange={setHeight} onClose={() => setOpen(false)}>
                  {Array.from({ length: 12 }, (_, index) => <p key={index} className="py-2">{`Car ${index + 1}`}</p>)}
                </DockedSheet>
              )
            : (
                <button type="button" className="btn btn-primary absolute bottom-4 left-4" onClick={() => setOpen(true)}>Open the garage</button>
              )}
        </div>
      </Sample>

      <Sample name="BottomTabBar icons and locked tabs" note="@ld/mobile-ui. A locked tab keeps its place and says what opens it. activeTo sends an open tab elsewhere, such as closing its sheet.">
        <div className="overflow-hidden border-2 border-base-300">
          <BottomTabBar
            variant="bold"
            items={[
              { to: '/playground/garage', label: 'Garage', icon: <Tab glyph="▣" />, activeTo: '/' },
              { to: '/playground/track', label: 'Track', icon: <Tab glyph="◎" />, activeTo: '/' },
              { to: '/playground/research', label: 'Research', icon: <Tab glyph="✎" />, locked: 'Opens after your first move' },
              { to: '/playground/moving', label: 'Move', icon: <Tab glyph="⌂" /> },
            ]}
            onLockedPress={item => toast.push(item.locked ?? '')}
          />
        </div>
      </Sample>

      <Sample name="createRenderLoop" note="@ld/game. Caps drawing at the tier's rate and steps down when frames come late. Still draws only when asked.">
        <RenderLoopDemo />
      </Sample>

      <Sample name="formatCompact" note="@ld/utils. Three figures and a suffix. A balance rounds down, a price rounds up.">
        <table className="ld-tabular w-full text-sm">
          <thead>
            <tr className="text-left">
              <th>Value</th>
              <th>Balance</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {COMPACT.map(value => (
              <tr key={value}>
                <td>{value.toLocaleString('en-GB')}</td>
                <td>{formatCompact(value)}</td>
                <td>{formatCompact(value, { round: 'up' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Sample>

      <Sample name="createIdleSession / createSnapshotStore" note="@ld/game and @ld/offline. Not drawn: the clock that pays foreground and away time once each, and the two-slot save with a checksum and read-back. See docs/shared-packages.md." />
    </PackageSection>
  )
}
