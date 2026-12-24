import type { CSSProperties } from 'react'
import type { Buttons, Prefs, Shape } from '@/lib/prefs'
import { SwitchRow } from '@ld/mobile-ui'
import { haptics } from '@/lib/feedback'
import { SIZES, SOLID, toSolid, updatePrefs, WALKS, WAYS_UP } from '@/lib/prefs'
import { Panel } from './Panel'

const WALK_WORDS = { arrows: 'Arrows', joystick: 'Joystick', follow: 'Follows thumb', tap: 'Just tap' } as const
const SIZE_WORDS = { small: 'Small', medium: 'Medium', large: 'Large' } as const
const WAY_WORDS = { any: 'Either', portrait: 'Upright', landscape: 'Sideways' } as const

/** Every choice about the buttons. The buttons stay in sight round it, and change as you choose. */
export function ControlsPanel({ prefs, shape, canLock, style, onClose }: {
  prefs: Prefs
  shape: Shape
  /** Whether this is a phone that lets a game choose which way up it goes. A browser does not, nor does a tablet. */
  canLock: boolean
  style: CSSProperties
  onClose: () => void
}) {
  const [hasBuzz, setBuzz] = haptics.useSetting()
  const mine = prefs[shape]
  const change = (patch: Partial<Buttons>) => updatePrefs({ [shape]: { ...mine, ...patch } })
  return (
    <Panel
      title="Controls"
      style={style}
      onClose={onClose}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={onClose}>Done</button>}
    >
      <Choice label="How you walk" columns="grid-cols-2" options={WALKS} words={WALK_WORDS} value={mine.walk} onChange={walk => change({ walk })} />
      <Choice label="Button size" columns="grid-cols-3" options={SIZES} words={SIZE_WORDS} value={mine.size} onChange={size => change({ size })} />
      <button type="button" className="btn btn-outline h-auto min-h-12" onClick={() => updatePrefs({ isSwapped: !prefs.isSwapped })}>
        {`A and B on the ${prefs.isSwapped ? 'left' : 'right'}. Swap`}
      </button>
      {shape === 'sideways'
        ? (
            <label className="flex flex-col gap-2">
              <span className="flex justify-between">
                <span>How solid the buttons are</span>
                <span aria-hidden="true">{`${prefs.solid}%`}</span>
              </span>
              <input
                type="range"
                className="range range-primary w-full"
                min={SOLID.least}
                max={SOLID.most}
                step={SOLID.step}
                value={prefs.solid}
                aria-valuetext={`${prefs.solid}%`}
                onChange={event => updatePrefs({ solid: toSolid(Number(event.target.value)) })}
              />
            </label>
          )
        : <p className="text-base-content/80">Turn your phone sideways to choose how solid the buttons are.</p>}
      {canLock
        ? <Choice label="Which way up" columns="grid-cols-[repeat(auto-fit,minmax(5.75rem,1fr))]" options={WAYS_UP} words={WAY_WORDS} value={prefs.wayUp} onChange={wayUp => updatePrefs({ wayUp })} />
        : null}
      <ul className="flex flex-col divide-y divide-base-300 rounded-box bg-base-200">
        <SwitchRow label="Sound" checked={prefs.hasSound} onChange={hasSound => updatePrefs({ hasSound })} />
        <SwitchRow label="Vibration" checked={hasBuzz} onChange={setBuzz} />
      </ul>
    </Panel>
  )
}

/** One of a few, all in sight. Radio buttons underneath, so the arrow keys and a screen reader know what they are. */
function Choice<Value extends string>({ label, columns, options, words, value, onChange }: {
  label: string
  columns: string
  options: readonly Value[]
  words: Record<Value, string>
  value: Value
  onChange: (value: Value) => void
}) {
  return (
    <fieldset className={`grid gap-2 ${columns}`}>
      <legend className="mb-1">{label}</legend>
      {options.map(option => (
        <label key={option} className="lf-choice">
          <input
            type="radio"
            name={label}
            className="sr-only"
            checked={option === value}
            onChange={() => {
              haptics.tick()
              onChange(option)
            }}
          />
          <span>{words[option]}</span>
        </label>
      ))}
    </fieldset>
  )
}
