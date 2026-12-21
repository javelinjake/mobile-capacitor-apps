import { MobileShell, ScreenContent } from '@ld/mobile-ui'
import { Link } from 'react-router'
import { ScreenHeader } from '@/components/layout/GameChrome'
import { appConfig } from '@/config/app.config'
import { OnboardingScreen } from '@/features/game/components/OnboardingScreen'
import { WelcomeChoices } from '@/features/settings/components/WelcomeChoices'
import { welcome } from '@/lib/welcome'

export function OnboardingPage() {
  const [seen, markSeen] = welcome.useSeen()
  // A new device's first choices come first, once (`appConfig.welcome`).
  if (appConfig.welcome && !seen) {
    return (
      <MobileShell column>
        <ScreenHeader title="Welcome to Pixel Pitch" sub="From the park to the Grand League" highlight />
        <WelcomeChoices onDone={markSeen} />
      </MobileShell>
    )
  }
  return (
    <MobileShell column>
      <ScreenHeader title="Found your club" sub="Then take it from the park to the Grand League" highlight />
      <ScreenContent>
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">
          <p className="text-center text-sm">
            Already have a club on another device?
            {' '}
            <Link className="link link-primary" to="/login?redirect=/club">Sign in to the cloud</Link>
          </p>
          <OnboardingScreen />
        </div>
      </ScreenContent>
    </MobileShell>
  )
}
