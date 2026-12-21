import { WelcomeSettings } from '@ld/mobile-ui'
import { setHintsOn, useHintSettings } from '@/hooks/use-hint-settings'
import { useSoundSetting } from '@/hooks/use-sound-setting'
import { buzz, useHapticsSetting } from '@/lib/haptics/haptics'
import { REPLAY_MODES, useReplayMode } from '@/lib/replay-mode'
import { play } from '@/lib/sound/sound'
import { SettingsChoice, SettingsSwitch } from './SettingsRows'

/**
 * The first choices on a new device, before the club is founded: sound, vibration, highlights during a match, hints.
 * Each is already on the game's pick, so Continue is the only tap needed, and each is in Settings too. Turning sound
 * or vibration on gives a taste of it. Motion is left to the phone's own setting.
 */
export function WelcomeChoices({ onDone }: { onDone: () => void }) {
  const [sound, setSound] = useSoundSetting()
  const [haptics, setHaptics] = useHapticsSetting()
  const [replays, setReplays] = useReplayMode()
  const hints = useHintSettings()
  return (
    <WelcomeSettings
      title="Before kick-off"
      intro="A few choices for this phone. Each is already on our pick."
      listClassName="flex flex-col bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)] [&>li+li]:border-t-2 [&>li+li]:border-slate"
      doneLabel="Continue"
      onDone={onDone}
    >
      <SettingsSwitch
        title="Sound effects"
        subtitle="Packs, matches, the arcade and buttons"
        on={sound}
        onChange={(on) => {
          setSound(on)
          if (on)
            play('goal', 0.6)
        }}
      />
      <SettingsSwitch
        title="Vibration"
        subtitle="A light tick on buttons, a buzz for goals and rewards"
        on={haptics}
        onChange={(on) => {
          setHaptics(on)
          if (on)
            buzz('success')
        }}
      />
      <SettingsChoice
        title="Match highlights"
        subtitle={REPLAY_MODES.find(entry => entry.mode === replays)!.hint}
        value={replays}
        options={REPLAY_MODES.map(entry => ({ value: entry.mode, label: entry.label }))}
        onChange={setReplays}
      />
      <SettingsSwitch title="Show hints" subtitle="New to the game? A finger shows the next thing to tap." on={!hints.off} onChange={setHintsOn} />
    </WelcomeSettings>
  )
}
