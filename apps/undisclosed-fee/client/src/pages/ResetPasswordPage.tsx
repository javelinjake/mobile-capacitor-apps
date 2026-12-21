import { ResetPasswordScreen } from '@ld/app-kit/auth-screens'
import { completePasswordReset } from '../features/auth/api/auth-actions'

export function ResetPasswordPage() {
  return <ResetPasswordScreen completeReset={completePasswordReset} />
}
