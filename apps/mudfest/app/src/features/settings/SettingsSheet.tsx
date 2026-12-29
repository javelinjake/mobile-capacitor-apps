import type { EffectsSetting } from '@ld/react-utils'
import type { QualitySetting } from '@/lib/prefs'
import { SegmentedControl, SettingsGroup, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'
import { useFestival } from '@/lib/game/use-festival'
import { prefs } from '@/lib/prefs'

// Only in the playtest build: a live build folds `isPlaytestBuild` to false and leaves this module out.
const PlaytestTools = isPlaytestBuild ? lazy(() => import('./PlaytestTools')) : null

const SAVE_STATUS = {
  idle: 'On this phone',
  saving: 'Saving…',
  saved: 'Saved on this phone',
  failed: 'Could not save. Trying again',
  locked: 'Not saving',
} as const

const QUALITY: { value: QualitySetting, label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'standard', label: '60 fps' },
  { value: 'eco', label: '30 fps' },
]

const MOTION: { value: EffectsSetting, label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'on', label: 'Reduce' },
  { value: 'off', label: 'Full' },
]

export function SettingsSheet() {
  const { saveStatus } = useFestival()
  const { sound, music, motion, quality, stopForSigns, lessRain } = prefs.use()
  const [vibration, setVibration] = haptics.useSetting()
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="flex flex-col gap-4 pb-[var(--safe-bottom)]">
      <SettingsGroup label="Play">
        <SwitchRow label="Stop for every sign" description="The clock stops when a yellow sign goes up, until you send a crew." checked={stopForSigns} onChange={on => prefs.update({ stopForSigns: on })} />
        <SwitchRow label="Less rain to look at" description="Just as wet underfoot." checked={lessRain} onChange={on => prefs.update({ lessRain: on })} />
      </SettingsGroup>

      <SettingsGroup label="Feel">
        <SwitchRow label="Vibration" checked={vibration} onChange={setVibration} />
        <SwitchRow label="Sound" description="Pops, splats and everything else in the field." checked={sound} onChange={on => prefs.update({ sound: on })} />
        <SwitchRow label="Music" description="Whoever’s on." checked={music} onChange={on => prefs.update({ music: on })} />
      </SettingsGroup>

      <SettingsGroup label="Motion" footer="Auto follows your phone’s setting. Reduce stops the camera moving about and keeps the crowd’s feet on the ground.">
        <li className="px-4 py-3">
          <SegmentedControl label="Motion" variant="blocks" options={MOTION} value={motion} onChange={value => prefs.update({ motion: value as EffectsSetting })} />
        </li>
      </SettingsGroup>

      <SettingsGroup label="Drawing" footer="Auto draws at 60 frames a second and drops to 30 if the phone cannot keep up. 30 saves battery.">
        <li className="px-4 py-3">
          <SegmentedControl label="Drawing" variant="blocks" options={QUALITY} value={quality} onChange={value => prefs.update({ quality: value as QualitySetting, tired: false })} />
        </li>
      </SettingsGroup>

      <SettingsGroup label="Progress" footer="Your fields and stars are saved on this phone only. Deleting the app deletes them.">
        <SettingsRow label="Save" value={SAVE_STATUS[saveStatus]} />
        <SettingsRow label="Start again" description="Deletes every field, star and weekend." destructive onClick={() => setConfirming(true)} />
      </SettingsGroup>

      {PlaytestTools
        ? (
            <Suspense fallback={null}>
              <PlaytestTools />
            </Suspense>
          )
        : null}

      <p className="text-center text-sm text-base-content/70">{`Mudfest ${import.meta.env.VITE_APP_VERSION}`}</p>

      <ConfirmDialog
        open={confirming}
        title="Start again?"
        body="This deletes your fields, your stars and the weekend you’re in on this phone. It cannot be undone."
        confirmLabel="Delete and start again"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          void festival.reset()
        }}
      />
    </div>
  )
}
