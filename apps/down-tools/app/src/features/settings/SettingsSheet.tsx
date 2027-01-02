import type { EffectsSetting } from '@ld/react-utils'
import type { QualitySetting } from '@/lib/prefs'
import { SegmentedControl, SettingsGroup, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { ConfirmDialog } from '@ld/ui'
import { lazy, Suspense, useState } from 'react'
import { isPlaytestBuild } from '@/lib/build'
import { haptics } from '@/lib/feedback'
import { game } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { updatePrefs, usePrefs } from '@/lib/prefs'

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
  { value: 'still', label: 'Still' },
]

const MOTION: { value: EffectsSetting, label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'on', label: 'Reduce' },
  { value: 'off', label: 'Full' },
]

export function SettingsSheet() {
  const view = useGame()
  const prefs = usePrefs()
  const [vibration, setVibration] = haptics.useSetting()
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="flex flex-col gap-4 pb-[var(--safe-bottom)]">
      <SettingsGroup label="Feel">
        <SwitchRow label="Vibration" description="A tick on every tap and a buzz when something big happens." checked={vibration} onChange={setVibration} />
        <SwitchRow label="Sound" checked={prefs.sound} onChange={sound => updatePrefs({ sound })} />
      </SettingsGroup>

      <SettingsGroup label="Motion" footer="Auto follows your phone's setting. Reduce stops the camera being knocked about and keeps the numbers still.">
        <li className="px-4 py-3">
          <SegmentedControl label="Motion" variant="blocks" options={MOTION} value={prefs.motion} onChange={value => updatePrefs({ motion: value as EffectsSetting })} />
        </li>
      </SettingsGroup>

      <SettingsGroup label="Drawing" footer="Auto draws at 60 frames a second and drops to 30 if the phone cannot keep up. Still redraws a few times a second and saves the most battery.">
        <li className="px-4 py-3">
          <SegmentedControl label="Drawing quality" variant="blocks" options={QUALITY} value={prefs.quality} onChange={value => updatePrefs({ quality: value as QualitySetting })} />
        </li>
      </SettingsGroup>

      <SettingsGroup label="Progress" footer="Your hole is saved on this phone only. Deleting the app deletes it.">
        <SettingsRow label="Save" value={SAVE_STATUS[view.saveStatus]} />
        <SettingsRow label="Start again" description="Deletes the hole, the shelf and everything you have learned." destructive onClick={() => setConfirming(true)} />
      </SettingsGroup>

      {PlaytestTools
        ? (
            <Suspense fallback={null}>
              <PlaytestTools dig={view.save.dig} />
            </Suspense>
          )
        : null}

      <p className="text-center text-xs text-base-content/70">{`Down Tools ${import.meta.env.VITE_APP_VERSION}`}</p>

      <ConfirmDialog
        open={confirming}
        title="Start again?"
        body="This deletes the hole, the shelf and everything you have learned on this phone. It cannot be undone."
        confirmLabel="Delete and start again"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          void game.reset()
        }}
      />
    </div>
  )
}
