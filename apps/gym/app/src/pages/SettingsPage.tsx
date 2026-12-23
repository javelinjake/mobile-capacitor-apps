import { AppBar, ScreenContent, SettingsGroup, SwitchRow } from '@ld/mobile-ui'
import { useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { AlertSettings } from '@/features/settings/AlertSettings'
import { BackupSettings } from '@/features/settings/BackupSettings'
import { kitKey } from '@/features/settings/kit'
import { KitSettings } from '@/features/settings/KitSettings'
import { SaveError } from '@/features/workout/SaveError'
import { canAlert } from '@/lib/alerts'
import { haptics } from '@/lib/feedback/haptics'

export function SettingsPage() {
  const navigate = useNavigate()
  const [vibration, setVibration] = haptics.useSetting()
  const { library, commit } = useWorkout()
  return (
    <>
      <AppBar title="Settings" onHome={() => navigate('/', { replace: true })} />
      <ScreenContent>
        <SaveError />
        <div className="drawing-frame border border-base-300 bg-base-100 p-4">
          {/* Switches save the moment they change; only the numbers below wait for their own Save. */}
          <SettingsGroup label="On this device">
            <SwitchRow label="Vibration" description="A light tap when you press a button." checked={vibration} onChange={setVibration} />
            <SwitchRow label="Rest finished vibration" description="When the timer reaches zero while Gym is open." checked={library.settings.restFeedback} onChange={value => void commit({ kind: 'settings', settings: { ...library.settings, restFeedback: value } }, library.revision)} />
            <SwitchRow label="Keep the screen on" description="During a workout, until half an hour passes with nothing logged." checked={library.settings.keepAwake} onChange={value => void commit({ kind: 'settings', settings: { ...library.settings, keepAwake: value } }, library.revision)} />
            <SwitchRow label="Show the bar" description="Plates for each side on barbell lifts." checked={library.settings.showBar} onChange={value => void commit({ kind: 'settings', settings: { ...library.settings, showBar: value } }, library.revision)} />
          </SettingsGroup>
        </div>
        {canAlert() && <AlertSettings />}
        <KitSettings key={kitKey(library.settings)} />
        <BackupSettings />
      </ScreenContent>
    </>
  )
}
