import type { NotificationPermission } from '@ld/mobile-ui'
import { AboutSettings, ActionSheet, NotificationSettings, ScreenContent, SettingsGroup, SettingsRow, SwitchRow } from '@ld/mobile-ui'
import { exportJson, getPlatform, openInAppBrowser } from '@ld/native'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { clearUserData } from '../../../app/session-data'
import { NameForm } from '../../../components/game/NameForm'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { edition } from '../../../config/client'
import { gameKeys, useProfile } from '../../../hooks/use-game'
import { authApi } from '../../../lib/auth/auth-api'
import { haptics } from '../../../lib/feedback/haptics'
import { gameApi } from '../../../lib/game/game-api'
import { isPlaytestBuild } from '../../../lib/platform/mock-storage'
import { checkPushNotifications, enablePushNotifications, forgetPushDevice, pushAvailable } from '../../../lib/push/push-registration'
import { crashReportsAvailable, crashReportsOn, setCrashReports } from '../../../lib/telemetry/crash-reports'
import { useAuthStore } from '../../../stores/auth.store'
import { formatError } from '../../../utils/format-error'
import { PlaytestTools } from './PlaytestTools'

const TYPES = [
  { id: 'todays-five', label: 'Today\'s five' },
  { id: 'mate-played', label: 'A mate has played' },
  { id: 'teaser', label: 'Teasers' },
  { id: 'last-one-in', label: 'Last one in' },
  { id: 'evening-reminder', label: 'Evening reminder' },
  { id: 'nudge', label: 'Nudges from mates' },
  { id: 'full-time', label: 'Deadline day' },
  { id: 'knocked-off-top', label: 'Knocked off top' },
  { id: 'weekly-result', label: 'Weekly result' },
]

export function SettingsScreen() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const toast = useToast()
  const user = useAuthStore(state => state.user)
  const logout = useAuthStore(state => state.logout)
  const deleteAccount = useAuthStore(state => state.deleteAccount)
  const { data: profile } = useProfile()
  const prefs = useQuery({ queryKey: gameKeys.notifications(), queryFn: gameApi.notificationPrefs })
  const [permission, setPermission] = useState<NotificationPermission>(() => (pushAvailable() ? 'prompt' : 'unsupported'))
  const [accountOpen, setAccountOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [vibration, setVibration] = haptics.useSetting()
  const [crashReports, setCrashReportsState] = useState(crashReportsOn)

  useEffect(() => {
    if (pushAvailable())
      void checkPushNotifications().then(value => setPermission(value as NotificationPermission))
  }, [])

  const update = (patch: Parameters<typeof gameApi.updateNotificationPrefs>[0]) => {
    gameApi.updateNotificationPrefs(patch)
      .then(next => client.setQueryData(gameKeys.notifications(), next))
      .catch(reason => toast.push(formatError(reason), 'error'))
  }

  const enabled = prefs.data ? TYPES.map(t => t.id).filter(id => !prefs.data.disabledTypes.includes(id)) : []
  return (
    <>
      <WindowHeader title="Settings" onBack={() => navigate(-1)} />
      <ScreenContent>
        <div className="flex flex-col gap-6">
          <NameForm key={profile?.name ?? ''} initial={profile?.name} onSaved={() => toast.push('Name saved', 'success')} />
          <NotificationSettings
            types={TYPES}
            enabled={enabled}
            disabled={!prefs.data}
            status={permission}
            onEnable={() => void enablePushNotifications().then(value => setPermission(value as NotificationPermission))}
            onToggle={(id, on) => update({ disabledTypes: on ? (prefs.data?.disabledTypes ?? []).filter(t => t !== id) : [...(prefs.data?.disabledTypes ?? []), id] })}
            quietHours={prefs.data?.quietHours ?? null}
            onQuietHoursChange={quietHours => update({ quietHours })}
            text={{ unsupportedBody: 'Get the app on your phone to hear when your mates have played. Three a day at most.' }}
          />
          <SettingsGroup label="The game">
            <SettingsRow label="How to play" description="The rules in four cards" onClick={() => navigate('/how-to-play')} />
          </SettingsGroup>
          <SettingsGroup label="Feel">
            <SwitchRow label="Vibration" description="A tick on every press, and a buzz as the clock runs down" checked={vibration} onChange={setVibration} />
          </SettingsGroup>
          {/* Off until the player turns it on: nothing is sent, and no SDK loads, before that. */}
          {crashReportsAvailable
            ? (
                <SettingsGroup label="Privacy">
                  <SwitchRow
                    label="Send crash reports"
                    description="When the app breaks, tell us what went wrong. Nothing about your answers."
                    checked={crashReports}
                    onChange={(next) => {
                      setCrashReportsState(next)
                      void setCrashReports(next)
                    }}
                  />
                </SettingsGroup>
              )
            : null}
          <SettingsGroup label="Account">
            {user?.isAnonymous
              ? <SettingsRow label="Save your account" description="Play on the web, iPhone and Android with the same leagues" onClick={() => navigate('/register?link=1')} />
              : <SettingsRow label="Account" value={user?.email ?? ''} onClick={() => setAccountOpen(true)} />}
            {user?.isAnonymous ? <SettingsRow label="I already have an account" onClick={() => navigate('/login')} /> : null}
            <SettingsRow label="Delete my account" destructive onClick={() => setDeleteOpen(true)} />
          </SettingsGroup>
          {/* Both stores want the privacy policy reachable from inside the app, not only from the store listing. */}
          <AboutSettings
            links={[
              { label: 'Privacy policy', url: import.meta.env.VITE_PRIVACY_URL },
              { label: 'Terms of use', url: import.meta.env.VITE_TERMS_URL },
              { label: 'Help and support', url: import.meta.env.VITE_SUPPORT_URL },
            ]}
            version={import.meta.env.VITE_APP_VERSION}
            build={import.meta.env.VITE_APP_BUILD}
            platform={getPlatform()}
            notes={edition().copy.screens.credits}
            onOpen={url => void openInAppBrowser(url)}
          />
          {isPlaytestBuild || import.meta.env.DEV ? <PlaytestTools /> : null}
        </div>
      </ScreenContent>
      <ActionSheet
        open={accountOpen}
        title="Account"
        onClose={() => setAccountOpen(false)}
        actions={[
          { label: 'Sign out', onSelect: () => { void forgetPushDevice().then(logout) } },
          { label: 'Export my data', onSelect: () => { void authApi.exportAccount().then(data => exportJson('my-data.json', data)).catch(reason => toast.push(formatError(reason), 'error')) } },
        ]}
      />
      <ConfirmDialog
        open={deleteOpen}
        title="Delete your account?"
        body="Your account, results and league places are deleted from our servers and this device. This cannot be undone."
        confirmLabel="Delete account"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          const userId = user?.id
          void deleteAccount()
            .then(async () => {
              if (userId)
                await clearUserData(userId)
              setDeleteOpen(false)
              navigate('/today')
            })
            .catch(reason => toast.push(formatError(reason), 'error'))
        }}
      />
    </>
  )
}
