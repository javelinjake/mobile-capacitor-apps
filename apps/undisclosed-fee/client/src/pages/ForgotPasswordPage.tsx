import { ForgotPasswordScreen } from '@ld/app-kit/auth-screens'
import { requestPasswordReset } from '../features/auth/api/auth-actions'

export function ForgotPasswordPage() {
  return <ForgotPasswordScreen requestReset={requestPasswordReset} />
}
