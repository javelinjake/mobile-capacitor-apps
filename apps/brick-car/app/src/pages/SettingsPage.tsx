import { SettingsGroup, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { Link } from 'react-router'
import { ScreenHeader } from '@/components/ScreenHeader'
import { haptics } from '@/lib/feedback'
import { usePrefs } from '@/stores/prefs.store'

/** A slider in a settings row, named by the row. */
function Range({ label, min, max, step, value, onChange, width = 'w-40' }: { label: string, min: number, max: number, step: number, value: number, onChange: (value: number) => void, width?: string }) {
  return <input type="range" className={`range range-secondary range-sm ${width}`} min={min} max={max} step={step} value={value} aria-label={label} onChange={event => onChange(Number(event.target.value))} />
}

export default function SettingsPage() {
  const { prefs, update } = usePrefs()
  const [vibration, setVibration] = haptics.useSetting()

  return (
    <main className="studs-bg flex h-full flex-col" style={{ paddingTop: 'var(--safe-top)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)', paddingBottom: 'var(--safe-bottom)' }}>
      <ScreenHeader title="Settings" back="/" end={<Link to="/help" className="btn-nav !min-h-10 !px-3 !text-sm">Help</Link>} />
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-y-auto px-3 pb-3">
        <div className="panel p-3">
          <SettingsGroup label="Play">
            <SettingsRow
              label="Build mode"
              value={(
                <span className="flex" role="radiogroup" aria-label="Build mode">
                  {(['easy', 'free'] as const).map(mode => (
                    <button key={mode} type="button" role="radio" aria-checked={prefs.buildMode === mode} onClick={() => update({ buildMode: mode })} className={`btn-nav !min-h-10 !px-4 !text-sm ${mode === 'easy' ? '!rounded-r-none' : '!rounded-l-none'}`}>
                      {mode === 'easy' ? 'Easy' : 'Free'}
                    </button>
                  ))}
                </span>
              )}
            />
            <SwitchRow label="Steering help" checked={prefs.steeringHelp} onChange={steeringHelp => update({ steeringHelp })} />
            <SettingsRow
              label="Camera"
              value={(
                <select className="select select-bordered select-sm" aria-label="Camera" value={prefs.camera} onChange={event => update({ camera: event.target.value as typeof prefs.camera })}>
                  <option value="chase">Chase</option>
                  <option value="close">Close</option>
                  <option value="high">High</option>
                  <option value="smart">Smart</option>
                </select>
              )}
            />
            <SwitchRow label="Lock camera behind car" checked={prefs.cameraLocked} onChange={cameraLocked => update({ cameraLocked })} />
            <SwitchRow label="Left-handed" checked={prefs.leftHanded} onChange={leftHanded => update({ leftHanded })} />
            <SettingsRow label="Control size" value={<Range label="Control size" min={0.8} max={1.4} step={0.05} value={prefs.controlScale} onChange={controlScale => update({ controlScale })} />} />
          </SettingsGroup>
        </div>
        <div className="panel p-3">
          <SettingsGroup label="Sound & display">
            <SettingsRow label="Music" value={<Range label="Music volume" min={0} max={1} step={0.05} value={prefs.musicVolume} onChange={musicVolume => update({ musicVolume })} />} />
            <SettingsRow label="Effects" value={<Range label="Effects volume" min={0} max={1} step={0.05} value={prefs.effectsVolume} onChange={effectsVolume => update({ effectsVolume })} />} />
            <SwitchRow label="Mute everything" checked={prefs.muted} onChange={muted => update({ muted })} />
            <SwitchRow label="Reduced motion" checked={prefs.reducedMotion} onChange={reducedMotion => update({ reducedMotion })} />
            <SwitchRow label="Simpler graphics (slower phones)" checked={prefs.graphics === 'simple'} onChange={simple => update({ graphics: simple ? 'simple' : 'full', graphicsChosen: true })} />
            <SwitchRow label="Show frame rate" checked={prefs.showFrameRate} onChange={showFrameRate => update({ showFrameRate })} />
            <SwitchRow label="Vibration" checked={vibration} onChange={setVibration} />
            <SettingsRow label="Tips" value={<button type="button" className="btn-nav !min-h-10 !text-sm" onClick={() => update({ tutorialSeen: [] })}>Show them again</button>} />
          </SettingsGroup>
        </div>
        <p className="col-span-2 text-center text-sm font-bold opacity-70">
          Version
          {' '}
          {import.meta.env.VITE_APP_VERSION}
          {import.meta.env.VITE_APP_BUILD ? ` (${import.meta.env.VITE_APP_BUILD})` : ''}
        </p>
      </div>
    </main>
  )
}
