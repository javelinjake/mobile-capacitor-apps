import { AppBar, ScreenContent, SettingsGroup, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { AlertSettings } from '@/features/settings/AlertSettings'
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
          <SettingsGroup label="On this device">
            <SwitchRow label="Vibration" description="A light tap when you press a button." checked={vibration} onChange={setVibration} />
            <SwitchRow label="Rest finished vibration" description="When the timer reaches zero while Gym is open." checked={library.settings.restFeedback} onChange={value => void commit({ kind: 'settings', settings: { ...library.settings, restFeedback: value } }, library.revision)} />
            <SwitchRow label="Keep the screen on" description="During a workout, until half an hour passes with nothing logged." checked={library.settings.keepAwake} onChange={value => void commit({ kind: 'settings', settings: { ...library.settings, keepAwake: value } }, library.revision)} />
            <SwitchRow label="Show the bar" description="Plates for each side on barbell lifts." checked={library.settings.showBar} onChange={value => void commit({ kind: 'settings', settings: { ...library.settings, showBar: value } }, library.revision)} />
          </SettingsGroup>
        </div>
        {canAlert() && <AlertSettings />}
        <div className="drawing-frame mt-6 border border-base-300 bg-base-100 p-4">
          <SettingsGroup label="Training and data">
            <SettingsRow label="Rest, bar and weights" description="What your gym has. Suggestions use it." onClick={() => navigate('/settings/kit')} />
            <SettingsRow label="Backup and export" description="A backup to restore, or your history as a spreadsheet." onClick={() => navigate('/settings/backup')} />
          </SettingsGroup>
        </div>
        <div className="drawing-frame mt-6 border border-base-300 bg-base-100 p-4">
          <SettingsGroup label="About">
            <SettingsRow label="How Gym works" onClick={() => navigate('/welcome')} />
            <SettingsRow label="About and privacy" onClick={() => navigate('/about')} />
          </SettingsGroup>
        </div>
      </ScreenContent>
    </>
  )
}
