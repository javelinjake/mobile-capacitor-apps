import { ActionSheet } from '@ld/mobile-ui'
import { exportJson, getPlatform, isNativePlatform } from '@ld/native'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { clearUserData } from '@/app/session-data'
import { SocialSignInButtons } from '@/components/auth/SocialSignInButtons'
import { useAlertPermission } from '@/hooks/use-alert-permission'
import { resetHints, setHintsOn, useHintSettings } from '@/hooks/use-hint-settings'
import { NOTIFICATION_TYPES, useNotificationSettings } from '@/hooks/use-notification-settings'
import { useSoundSetting } from '@/hooks/use-sound-setting'
import { authApi } from '@/lib/auth/auth-api'
import { socialProviders } from '@/lib/auth/social'
import { useHapticsSetting } from '@/lib/haptics/haptics'
import { LEGAL_LINKS, openLegal } from '@/lib/legal-links'
import { isPlaytestBuild } from '@/lib/platform/mock-storage'
import { checkCrewAlerts, crewAlertsOn, disableCrewAlerts, enableCrewAlerts, forgetPushDevice, pushAvailable, sendTestPush } from '@/lib/push/push-registration'
import { REPLAY_MODES, useReplayMode } from '@/lib/replay-mode'
import { analyticsAvailable, crashReportsAvailable, crashReportsOn, setAnalyticsConsent, setCrashReports, telemetry } from '@/lib/telemetry/telemetry'
import { useAuthStore } from '@/stores/auth.store'
import { formatError } from '@/utils/format-error'
import { PlaytestTools } from './PlaytestTools'
import { SettingsChoice, SettingsGroup, SettingsRow, SettingsSwitch } from './SettingsRows'

export function SettingsOverview() {
  const logout = useAuthStore(state => state.logout)
  const deleteAccount = useAuthStore(state => state.deleteAccount)
  const user = useAuthStore(state => state.user)
  const navigate = useNavigate()
  const toast = useToast()
  const [alerts, setAlert] = useNotificationSettings()
  const [permission, askPermission] = useAlertPermission()
  const [sound, setSound] = useSoundSetting()
  const [haptics, setHaptics] = useHapticsSetting()
  const [replays, setReplays] = useReplayMode()
  const hints = useHintSettings()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [sharing, setSharing] = useState(() => telemetry.consent.analytics)
  const [crashReports, setCrashReportsState] = useState(crashReportsOn)
  const [crewNews, setCrewNews] = useState(() => pushAvailable && crewAlertsOn())
  const [pushPermission, setPushPermission] = useState<string>('prompt')
  useEffect(() => {
    if (pushAvailable)
      void checkCrewAlerts().then(setPushPermission)
  }, [])
  return (
    <div className="flex flex-col gap-5">
      <SettingsGroup label="Sound">
        <SettingsSwitch title="Sound effects" subtitle="Packs, matches, the arcade and buttons" on={sound} onChange={setSound} />
        <SettingsSwitch title="Vibration" subtitle="A light tick on buttons, a buzz for goals and rewards" on={haptics} onChange={setHaptics} />
      </SettingsGroup>

      <SettingsGroup label="Game">
        <SettingsRow title="Shop" subtitle="League Pass, gems, kits and restore purchases" onClick={() => navigate('/shop?from=settings')} />
        <SettingsChoice title="Match highlights" subtitle={REPLAY_MODES.find(entry => entry.mode === replays)!.hint} value={replays} options={REPLAY_MODES.map(entry => ({ value: entry.mode, label: entry.label }))} onChange={setReplays} />
        <SettingsSwitch title="Show hints" subtitle="A finger on the next thing to tap, and a short pop-up on each new screen" on={!hints.off} onChange={setHintsOn} />
        <SettingsRow
          title="Show hints again"
          subtitle="Every hint and pop-up, from the start"
          onClick={() => {
            resetHints()
            toast.push('Hints are on again, from the start', 'success')
          }}
        />
        {crashReportsAvailable
          ? (
              <SettingsSwitch
                title="Send crash reports"
                on={crashReports}
                onChange={(next) => {
                  setCrashReportsState(next)
                  void setCrashReports(next)
                }}
              />
            )
          : null}
        {analyticsAvailable
          ? (
              <SettingsSwitch
                title="Share usage data"
                subtitle="Helps improve the game. Nothing that identifies you"
                on={sharing}
                onChange={(next) => {
                  setSharing(next)
                  void setAnalyticsConsent(next)
                }}
              />
            )
          : null}
      </SettingsGroup>

      <SettingsGroup label="Notifications">
        {permission === 'prompt' ? <SettingsRow title="Turn on alerts" subtitle="The phone has not been asked yet. At most 3 a day, never at night." onClick={() => void askPermission()} /> : null}
        {permission === 'denied' ? <SettingsRow title="Alerts are off on this phone" subtitle="Turn them on in the phone's Settings, under Notifications, for Pixel Pitch." /> : null}
        {permission === 'granted' ? <SettingsRow title="Alerts are on" subtitle="Choose which ones below. At most 3 a day, never at night." /> : null}
        {NOTIFICATION_TYPES.map(entry => (
          <SettingsSwitch
            key={entry.type}
            title={entry.label}
            on={alerts.includes(entry.type)}
            onChange={(on) => {
              setAlert(entry.type, on)
              // The first time one is turned on, ask the phone for permission to show alerts.
              if (on && isNativePlatform())
                void import('@ld/native/notifications').then(({ requestNotificationPermission }) => requestNotificationPermission())
            }}
          />
        ))}
        {pushAvailable
          ? (
              <>
                <SettingsSwitch
                  title="Crew news"
                  subtitle="When someone asks to join, lets you in, promotes you or removes you. Sent as it happens."
                  on={crewNews && pushPermission !== 'denied'}
                  onChange={(on) => {
                    setCrewNews(on)
                    const change = on
                      ? enableCrewAlerts().then((permission) => {
                          setPushPermission(permission)
                          if (permission === 'denied')
                            toast.push('Alerts are off for Pixel Pitch in the phone\'s Settings.', 'info')
                        })
                      : disableCrewAlerts()
                    void change.catch(reason => toast.push(formatError(reason), 'error'))
                  }}
                />
                {crewNews && pushPermission === 'granted'
                  ? (
                      <SettingsRow
                        title="Send a test"
                        subtitle="Checks crew news reaches this phone"
                        onClick={() => {
                          void sendTestPush()
                            .then(result => toast.push(result.configured ? 'Test sent' : 'Crew news is not set up on the server yet', 'info'))
                            .catch(reason => toast.push(formatError(reason), 'error'))
                        }}
                      />
                    )
                  : null}
              </>
            )
          : null}
      </SettingsGroup>

      <SettingsGroup label="Ads">
        <SettingsRow title="Only when you choose" subtitle="An ad plays only when you tap to watch one, for a reward or one more go. They are not personalised. League Pass holders get the rewards with no ad." />
        {isNativePlatform() && import.meta.env.VITE_DATA_MODE === 'live'
          ? <SettingsRow title="Ad choices" subtitle="Change what you agreed to for ads, in Google's own form." onClick={() => void import('@ld/native/ads').then(({ showAdChoices }) => showAdChoices())} />
          : null}
        {isPlaytestBuild ? <SettingsRow title="Pretend ads in this build" subtitle="The playtest shows a two-second stand-in and pays the reward." /> : null}
      </SettingsGroup>

      {/* A playtest build is offline, with no server to save to. */}
      {user?.isAnonymous && !isPlaytestBuild
        ? (
            <SettingsGroup label="Cloud save">
              {socialProviders().length > 0
                ? (
                    <li className="flex flex-col gap-2 px-3.5 py-3">
                      <span className="text-sm text-muted">Keep your club safe and play on any device, with the account already on this phone.</span>
                      <SocialSignInButtons from="settings" />
                    </li>
                  )
                : null}
              <SettingsRow title={socialProviders().length > 0 ? 'Save with email' : 'Save to the cloud'} subtitle="Keep your club safe and play on any device" onClick={() => navigate('/register?link=1')} />
              <SettingsRow title="Sign in to the cloud" subtitle="Already have a cloud club? Play it here" onClick={() => navigate('/login?redirect=/club')} />
              <SettingsRow title="This device" subtitle="Export or delete" onClick={() => setSheetOpen(true)} />
            </SettingsGroup>
          )
        : null}
      {user?.isAnonymous
        ? null
        : (
            <SettingsGroup label="Account">
              <SettingsRow title="Account" subtitle={user?.email ?? 'Sign out, export or delete'} onClick={() => setSheetOpen(true)} />
            </SettingsGroup>
          )}

      {/* Both stores want the privacy policy reachable from inside the app, not only from the store listing. */}
      <SettingsGroup label="About">
        {LEGAL_LINKS.map(link => <SettingsRow key={link.label} title={link.label} onClick={() => openLegal(link.url)} />)}
        <SettingsRow title="Version" subtitle={`${import.meta.env.VITE_APP_VERSION}${import.meta.env.VITE_APP_BUILD ? ` (${import.meta.env.VITE_APP_BUILD})` : ''} · ${getPlatform()}`} />
      </SettingsGroup>

      {isPlaytestBuild ? <PlaytestTools /> : null}
      <ActionSheet
        open={sheetOpen}
        title={user?.isAnonymous ? 'This device' : 'Account'}
        onClose={() => setSheetOpen(false)}
        actions={[
          ...(user?.isAnonymous ? [] : [{ label: 'Sign out', onSelect: () => { void forgetPushDevice().then(logout) } }]),
          {
            label: 'Export my data',
            onSelect: () => {
              void authApi.exportAccount().then(data => exportJson('my-data.json', data)).catch(reason => toast.push(formatError(reason), 'error'))
            },
          },
          { label: user?.isAnonymous ? 'Delete my club' : 'Delete my account', destructive: true, onSelect: () => setDeleteOpen(true) },
        ]}
      />
      <ConfirmDialog
        open={deleteOpen}
        title={user?.isAnonymous ? 'Delete your club?' : 'Delete your account?'}
        body={user?.isAnonymous ? 'Your club is deleted from this device and our servers. This cannot be undone.' : 'Your account and everything in it is deleted from our servers and from this device. This cannot be undone.'}
        confirmLabel={user?.isAnonymous ? 'Delete club' : 'Delete account'}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          const userId = user?.id
          void deleteAccount()
            .then(async () => {
              if (userId)
                await clearUserData(userId)
              setDeleteOpen(false)
              navigate('/')
            })
            .catch((reason) => {
              toast.push(formatError(reason), 'error')
              setDeleteOpen(false)
            })
        }}
      />
    </div>
  )
}
