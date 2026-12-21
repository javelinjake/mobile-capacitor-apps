import type { Presentation } from './catalogue'
import type { Layer, Preview } from './inspection'
import type { Move } from './moves'
import type { KitName } from './players'
import { formatNumber } from '@ld/utils/number/format-number'
import { useMemo } from 'react'
import { families, seededPresentation } from './catalogue'
import { ballSize, diagnostics, layers, marks, previews } from './inspection'
import { moves } from './moves'
import { kits } from './players'

interface Props {
  move: Move
  index: number
  onScene: (index: number) => void
  now: () => number
  seek: (at: number) => void
  enabled: Layer[]
  onEnabled: (layers: Layer[]) => void
  presentation: Presentation
  onPresentation: (presentation: Presentation) => void
  seed: string
  onSeed: (seed: string) => void
  preview: Preview
  onPreview: (preview: Preview) => void
}

const kitNames = Object.keys(kits) as KitName[]
const toggle = <T,>(items: T[], item: T) => items.includes(item) ? items.filter(other => other !== item) : [...items, item]

// Development controls for the standalone viewer. Nothing here reaches the game.
export function Inspector(props: Props) {
  const { move, presentation, presentation: { look } } = props
  const warning = useMemo(() => diagnostics(move), [move])
  const width = previews[props.preview]
  const ball = useMemo(() => width ? ballSize(move, width) : undefined, [move, width])
  const family = families.find(option => option.scenes?.includes(moves[props.index].id)) ?? families[0]
  const set = (change: Partial<Presentation['look']>) => props.onPresentation({ ...presentation, look: { ...look, ...change } })
  const select = (label: string, value: string, options: readonly string[], onChange: (value: string) => void) => (
    <label className="flex items-center gap-1">
      {label}
      <select className="select select-sm" value={value} onChange={event => onChange(event.currentTarget.value)}>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
    </label>
  )
  return (
    <details className="pp-inspector">
      <summary>Inspect replay</summary>
      <div className="flex flex-wrap gap-1">
        <button type="button" className="btn" onClick={() => props.seek(props.now() - 0.02)}>−1 frame</button>
        <button type="button" className="btn" onClick={() => props.seek(props.now() + 0.02)}>+1 frame</button>
        {Object.entries(marks(move)).map(([label, at]) => <button key={label} type="button" className="btn" onClick={() => props.seek(at)}>{label}</button>)}
        {layers.map(layer => (
          <button key={layer} type="button" className="btn" aria-pressed={props.enabled.includes(layer)} onClick={() => props.onEnabled(toggle(props.enabled, layer))}>{layer}</button>
        ))}
        <button type="button" className="btn" aria-pressed={look.shadows} onClick={() => set({ shadows: !look.shadows })}>Shadows</button>
      </div>
      <div className="pp-inspector-fields">
        <label className="flex items-center gap-1">
          Family
          <select
            className="select select-sm"
            value={family.name}
            onChange={(event) => {
              const scene = families.find(option => option.name === event.currentTarget.value)?.scenes?.[0]
              if (scene)
                props.onScene(moves.findIndex(option => option.id === scene))
            }}
          >
            {families.map(option => (
              <option key={option.name} value={option.name} disabled={!option.scenes}>
                {option.scenes ? option.name : `${option.name} · 0 of 3 drawn`}
              </option>
            ))}
          </select>
        </label>
        {select('Variation', family.variations[family.scenes?.indexOf(moves[props.index].id) ?? 0], family.variations, (value) => {
          const scene = family.scenes?.[family.variations.indexOf(value)]
          if (scene)
            props.onScene(moves.findIndex(option => option.id === scene))
        })}
        <label className="flex items-center gap-1">
          Seed
          <input
            className="input input-sm w-24"
            value={props.seed}
            placeholder="authored"
            onChange={(event) => {
              const seed = event.currentTarget.value.trim()
              props.onSeed(seed)
              if (seed)
                props.onPresentation(seededPresentation(seed, look.shadows))
            }}
          />
        </label>
        <button type="button" className="btn" aria-pressed={presentation.side === -1} onClick={() => props.onPresentation({ ...presentation, side: presentation.side === 1 ? -1 : 1 })}>
          Attack
          {' '}
          {presentation.side === 1 ? 'as drawn' : 'mirrored'}
        </button>
        {select('Harbour Town', look.home, kitNames.filter(name => name !== look.away), home => set({ home: home as KitName }))}
        {select('Emberland', look.away, kitNames.filter(name => name !== look.home), away => set({ away: away as KitName }))}
        {select('Preview', props.preview, Object.keys(previews), preview => props.onPreview(preview as Preview))}
      </div>
      <small>
        {warning}
        {ball && ` · Ball ${formatNumber(ball[0], { decimals: 1 })}–${formatNumber(ball[1], { decimals: 1 })} px across at ${width} px`}
      </small>
    </details>
  )
}
