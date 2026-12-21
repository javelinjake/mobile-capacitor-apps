import { RegisterScreen } from '@ld/app-kit/auth-screens'
import { useNavigate } from 'react-router'
import { SocialSignInButtons } from '@/components/auth/SocialSignInButtons'
import { appConfig } from '@/config/app.config'
import { registerWithEmail } from '@/features/auth/api/auth-actions'
import { AccountGiftLine } from '@/features/game/components/AccountGift'
import { socialProviders, socialReach } from '@/lib/auth/social'
import { useAuthStore } from '@/stores/auth.store'

export function RegisterPage() {
  const guest = useAuthStore(state => Boolean(state.user?.isAnonymous))
  const navigate = useNavigate()
  const oneTap = socialProviders().length > 0

  return (
    <RegisterScreen
      register={registerWithEmail}
      guest={guest}
      linkingTitle="Save to the cloud"
      linkingIntro={(
        <>
          <p className="mb-3 text-sm opacity-70">Create an account to keep your club safe, join a crew, and play on any device: phone, tablet or the web.</p>
          <div className="mb-3"><AccountGiftLine lead="Your welcome gift:" /></div>
        </>
      )}
      linkingSentNote=" Your club on this device is saved to the account when you do."
      beforeForm={linking => oneTap
        ? (
            <div className="mb-2 flex flex-col gap-2">
              <SocialSignInButtons from="register" guestNote={false} onSignedIn={() => navigate(appConfig.defaultRoute)} />
              <p className="text-xs opacity-70">
                {`This opens your club on ${socialReach()}. To play on the web as well, use email.`}
                {linking ? ' If that account already has a club, you get that club instead of this one.' : ''}
              </p>
              <div className="divider text-sm">or use email</div>
            </div>
          )
        : null}
    />
  )
}
