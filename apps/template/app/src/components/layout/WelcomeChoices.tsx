import { AppBar, MobileShell, SwitchRow, WelcomeSettings } from '@ld/mobile-ui'
import { useTheme } from '@/hooks/use-theme'
import { haptics } from '@/lib/feedback/haptics'

/**
 * The first choices on a new device, before the first screen: each already on the app's pick, so Continue is the only
 * tap needed, and each in Settings too. Add the app's own (sound, what plays by itself); leave motion to the phone.
 * Turn the screen off with `welcome: false` in `config/app.config.ts`.
 */
export function WelcomeChoices({ onDone }: { onDone: () => void }) {
  const { isDark, toggleTheme } = useTheme()
  const [vibration, setVibration] = haptics.useSetting()
  return (
    <MobileShell>
      <AppBar title="Welcome" />
      <WelcomeSettings title="Before you start" intro="A few choices for this phone." onDone={onDone}>
        <SwitchRow label="Dark mode" checked={isDark} onChange={toggleTheme} />
        <SwitchRow
          label="Vibration"
          description="A tick on every press"
          checked={vibration}
          onChange={(on) => {
            setVibration(on)
            if (on)
              haptics.buzz('success')
          }}
        />
      </WelcomeSettings>
    </MobileShell>
  )
}
