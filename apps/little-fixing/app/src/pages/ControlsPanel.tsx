import type { PageProps } from '@/components/page-props'
import type { Buttons } from '@/lib/prefs'
import { SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { isNativePlatform } from '@ld/native'
import { Panel } from '@/components/Panel'
import { Choice } from '@/features/phone/Choice'
import { SIZE_WORDS, WALK_WORDS, WAY_WORDS } from '@/features/phone/control-words'
import { canLockWayUp } from '@/lib/layout'
import { SIZES, SOLID, tapsGround, toSolid, updatePrefs, usePrefs, WALKS, WAYS_UP } from '@/lib/prefs'

/** Every choice about the buttons. The buttons stay in sight round it, and change as you choose. */
export function ControlsPanel({ shape, style, play }: PageProps<'controls'>) {
  const prefs = usePrefs()
  // A phone lets a game choose which way up it goes. A browser does not, nor does a tablet.
  const canLock = isNativePlatform() && canLockWayUp(window.screen)
  const mine = prefs[shape]
  const change = (patch: Partial<Buttons>) => updatePrefs({ [shape]: { ...mine, ...patch } })
  return (
    <Panel
      title="Controls"
      style={style}
      onClose={play.closePage}
      footer={<button type="button" className="btn btn-primary flex-1" onClick={play.closePage}>Done</button>}
    >
      <Choice label="How you walk" columns="grid-cols-2" options={WALKS} words={WALK_WORDS} value={mine.walk} onChange={walk => change({ walk })} />
      <Choice label="Button size" columns="lf-share" options={SIZES} words={SIZE_WORDS} value={mine.size} onChange={size => change({ size })} />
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
      <ul className="lf-rows">
        {shape === 'sideways'
          ? (
              <SwitchRow
                label="Tap the village to walk"
                description="Off, a tap only takes you to people, doors and things"
                checked={tapsGround(prefs, shape)}
                disabled={mine.walk === 'tap'}
                onChange={tapsToWalk => updatePrefs({ tapsToWalk })}
              />
            )
          : null}
        <SettingsRow label="More settings" description="Words, sound and shells" onClick={() => play.open({ kind: 'settings' })} />
      </ul>
    </Panel>
  )
}
