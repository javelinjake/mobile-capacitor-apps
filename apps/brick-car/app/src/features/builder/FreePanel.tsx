import type { CarDirection, CarDocument, CompileResult, WheelGroup } from '@ld/brick-car-core'
import { directionDelta, formatDistance, STUD_M, suggestDuplicateOffset } from '@ld/brick-car-core'
import { useState } from 'react'
import { idRandom } from '@/lib/ids'
import { useEditor } from '@/stores/editor.store'

type Tab = 'move' | 'info' | 'wheels'

const MOVES: Array<{ id: CarDirection, label: string }> = [
  { id: 'forward', label: 'Forward' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'up', label: 'Up' },
  { id: 'down', label: 'Down' },
]

const FORWARDS: Array<{ dir: readonly [number, number], label: string }> = [
  { dir: [0, 1], label: '+Z' },
  { dir: [1, 0], label: '+X' },
  { dir: [0, -1], label: '−Z' },
  { dir: [-1, 0], label: '−X' },
]

const studs = (metres: number) => (metres / STUD_M).toFixed(1)

function Toggle({ on, label, onChange }: { on: boolean, label: string, onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`btn-nav !min-h-9 !px-2 !text-xs ${on ? '!bg-secondary !text-secondary-content' : ''}`}>
      {label}
    </button>
  )
}

/**
 * The extra Free Build tools: nudge the selection around, copy it, read the car's numbers, set which wheels drive,
 * steer and brake, and choose which way is forward. All of it works on the same car Easy Build edits.
 */
export function FreePanel({ car, compiled, multi, onMulti }: { car: CarDocument, compiled: CompileResult | null, multi: boolean, onMulti: (on: boolean) => void }) {
  const editor = useEditor()
  const [tab, setTab] = useState<Tab>('move')
  const selected = editor.selection

  const move = (direction: CarDirection) => {
    if (selected.length > 0)
      editor.run({ type: 'move', ids: selected, delta: directionDelta(car.forward, direction) })
  }

  const duplicate = () => {
    const offset = suggestDuplicateOffset(car, selected, { random: idRandom })
    if (offset)
      editor.run({ type: 'duplicate', ids: selected, offset })
    else
      useEditor.setState({ issue: { message: 'There is no free space next to this piece to put a copy.' } })
  }

  const vehicle = compiled?.ok ? compiled.vehicle : null
  const groupLabel = (group: WheelGroup, index: number) => `Wheels ${index + 1} (${group.instanceIds.length})`

  return (
    <div className="panel pointer-events-auto flex w-52 flex-col gap-2 p-2">
      <div className="flex gap-1" role="tablist">
        {(['move', 'info', 'wheels'] as const).map(id => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`btn-nav !min-h-8 flex-1 !px-1 !text-xs ${tab === id ? '!bg-secondary !text-secondary-content' : ''}`}>
            {id === 'move' ? 'Move' : id === 'info' ? 'Info' : 'Wheels'}
          </button>
        ))}
      </div>

      {tab === 'move' && (
        <div className="flex flex-col gap-2">
          <Toggle on={multi} label={multi ? 'Select several: on' : 'Select several: off'} onChange={onMulti} />
          <div className="grid grid-cols-3 gap-1">
            {MOVES.map(item => (
              <button key={item.id} type="button" disabled={selected.length === 0} onClick={() => move(item.id)} className="btn-nav !min-h-10 !px-1 !text-xs disabled:opacity-40">{item.label}</button>
            ))}
          </div>
          <div className="flex gap-1">
            <button type="button" disabled={selected.length === 0} onClick={duplicate} className="btn-nav !min-h-10 flex-1 !px-1 !text-xs disabled:opacity-40">Copy</button>
            <button type="button" onClick={() => editor.select(car.instances.map(instance => instance.id))} className="btn-nav !min-h-10 flex-1 !px-1 !text-xs">All</button>
          </div>
          <p className="text-[0.7rem] font-semibold leading-tight opacity-80">
            {selected.length === 0 ? 'Tap a piece to select it.' : `${selected.length} selected. Moves follow the car: forward is where it faces.`}
          </p>
        </div>
      )}

      {tab === 'info' && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs font-bold">
          <dt className="opacity-70">Pieces</dt>
          <dd>{car.instances.length}</dd>
          {vehicle
            ? (
                <>
                  <dt className="opacity-70">Size</dt>
                  <dd>
                    {studs(vehicle.dimensions.length)}
                    {' '}
                    ×
                    {' '}
                    {studs(vehicle.dimensions.width)}
                    {' '}
                    ×
                    {' '}
                    {studs(vehicle.dimensions.height)}
                  </dd>
                  <dt className="opacity-70">Weight</dt>
                  <dd>
                    {vehicle.mass.toFixed(2)}
                    {' '}
                    kg
                  </dd>
                  <dt className="opacity-70">Balance</dt>
                  <dd>{balance(vehicle)}</dd>
                  <dt className="opacity-70">Ground gap</dt>
                  <dd>{formatDistance(vehicle.groundClearance)}</dd>
                  <dt className="opacity-70">Wheels</dt>
                  <dd>{vehicle.wheels.length}</dd>
                  <dt className="opacity-70">Air area</dt>
                  <dd>
                    {(vehicle.aero.frontArea * 10000).toFixed(0)}
                    {' '}
                    cm² (estimated)
                  </dd>
                </>
              )
            : <dd className="col-span-2 opacity-80">Add wheels to see more.</dd>}
        </dl>
      )}

      {tab === 'wheels' && (
        <div className="flex flex-col gap-2">
          {car.wheelGroups.length === 0 && <p className="text-xs font-semibold opacity-80">No wheels yet.</p>}
          {car.wheelGroups.map((group, index) => (
            <div key={group.id} className="flex flex-col gap-1 rounded-lg border border-secondary/40 p-1">
              <button type="button" className="text-left text-xs font-extrabold" onClick={() => editor.select(group.instanceIds)}>{groupLabel(group, index)}</button>
              <div className="flex flex-wrap gap-1">
                <Toggle on={group.drive} label="Drive" onChange={drive => editor.run({ type: 'set-roles', groupId: group.id, roles: { drive } })} />
                <Toggle on={group.steer} label="Steer" onChange={steer => editor.run({ type: 'set-roles', groupId: group.id, roles: { steer } })} />
                <Toggle on={group.brake} label="Brake" onChange={brake => editor.run({ type: 'set-roles', groupId: group.id, roles: { brake } })} />
                {group.steer && <Toggle on={group.steerDirection === -1} label="Reverse" onChange={reverse => editor.run({ type: 'set-roles', groupId: group.id, roles: { steerDirection: reverse ? -1 : 1 } })} />}
              </div>
            </div>
          ))}
          <div className="flex flex-col gap-1">
            <span className="text-xs font-extrabold">Forward is</span>
            <div className="grid grid-cols-4 gap-1">
              {FORWARDS.map(item => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={car.forward[0] === item.dir[0] && car.forward[1] === item.dir[1]}
                  onClick={() => editor.run({ type: 'set-forward', forward: item.dir })}
                  className={`btn-nav !min-h-9 !px-0 !text-xs ${car.forward[0] === item.dir[0] && car.forward[1] === item.dir[1] ? '!bg-accent !text-accent-content' : ''}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="text-[0.7rem] font-semibold opacity-80">The yellow arrow shows it.</span>
          </div>
        </div>
      )}
    </div>
  )
}

/** Where the weight sits along the car: 50% is level, more is towards the front. */
function balance(vehicle: NonNullable<Extract<CompileResult, { ok: true }>['vehicle']>) {
  const { front, rear } = vehicle.support
  const span = front + rear
  if (span <= 0)
    return 'n/a'
  const share = (rear / span) * 100
  return `${share.toFixed(0)}% front`
}
