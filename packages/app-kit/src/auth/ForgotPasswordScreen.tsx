import { EmailInput, FormActions, LdForm, SubmitButton } from '@ld/forms'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatError } from '../format-error'
import { AUTH_PATHS } from './actions'
import { forgotPasswordSchema } from './schemas'

export interface ForgotPasswordScreenProps {
  /** `requestPasswordReset` from `createAuthActions`. */
  requestReset: (email: string) => Promise<unknown>
}

/** Asks for a reset link. Says the same thing whether or not there is an account, so it cannot be used to find one. */
export function ForgotPasswordScreen({ requestReset }: ForgotPasswordScreenProps) {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (sent) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p role="status" className="text-sm">If there is an account for that address, we sent a link to choose a new password.</p>
        <Link className="btn btn-primary" to={AUTH_PATHS.login}>Back to sign in</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Reset your password</h1>
      <LdForm
        schema={forgotPasswordSchema}
        defaultValues={{ email: '' }}
        onSubmit={async (values) => {
          setError(null)
          try {
            await requestReset(values.email)
            setSent(true)
          }
          catch (reason) {
            setError(formatError(reason))
          }
        }}
      >
        {form => (
          <>
            <EmailInput name="email" label="Email" control={form.control} />
            {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
            <FormActions>
              <SubmitButton label="Send reset link" pendingLabel="Sending…" pending={form.formState.isSubmitting} />
            </FormActions>
          </>
        )}
      </LdForm>
      <p className="mt-4 text-sm"><Link className="link" to={AUTH_PATHS.login}>Back to sign in</Link></p>
    </div>
  )
}
