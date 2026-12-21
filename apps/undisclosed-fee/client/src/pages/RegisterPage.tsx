import { RegisterScreen } from '@ld/app-kit/auth-screens'
import { registerWithEmail } from '../features/auth/api/auth-actions'
import { useAuthStore } from '../stores/auth.store'

export function RegisterPage() {
  const guest = useAuthStore(state => Boolean(state.user?.isAnonymous))
  return <RegisterScreen register={registerWithEmail} guest={guest} />
}
