import type { ReactNode } from 'react'
import type { RegisterFormValues } from './schemas'
import { EmailInput, FormActions, LdForm, PasswordInput, SubmitButton, TextInput } from '@ld/forms'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { formatError } from '../format-error'
import { AUTH_PATHS } from './actions'
import { registerSchema } from './schemas'

export interface RegisterScreenProps {
  /** `registerWithEmail` from `createAuthActions`. */
  register: (values: RegisterFormValues) => Promise<unknown>
  /** The person is signed in as a guest, so the account keeps what they made. `?link=1` says the same. */
  guest: boolean
  /** The app's words for a guest saving their progress: the heading, what it gets them, and the email's promise. */
  linkingTitle?: string
  linkingIntro?: ReactNode
  linkingSentNote?: string
  /** Above the email form: one-tap sign-in, for example. Given whether the person is saving a guest's progress. */
  beforeForm?: (linking: boolean) => ReactNode
}

const GUEST_INTRO = <p className="mb-3 text-sm opacity-70">Create an account and what you made as a guest stays with you, on every device.</p>

/** Creates an account with email and password. Nobody is signed in until the confirmation link is opened. */
export function RegisterScreen(props: RegisterScreenProps) {
  const {
    register,
    linkingTitle = 'Keep your progress',
    linkingIntro = GUEST_INTRO,
    linkingSentNote = ' Everything you made as a guest comes with you.',
  } = props
  const [params] = useSearchParams()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const linking = props.guest || params.get('link') === '1'

  if (sentTo) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p role="status" className="text-sm">
          We sent a link to
          {' '}
          <strong>{sentTo}</strong>
          . Open it to confirm your address, then sign in.
          {linking ? linkingSentNote : ''}
        </p>
        <Link className="btn btn-primary" to={AUTH_PATHS.login}>Go to sign in</Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">{linking ? linkingTitle : 'Create an account'}</h1>
      {linking ? linkingIntro : null}
      {props.beforeForm?.(linking)}
      <LdForm
        schema={registerSchema}
        defaultValues={{ name: '', email: '', password: '' }}
        onSubmit={async (values) => {
          setError(null)
          try {
            await register(values)
            setSentTo(values.email)
          }
          catch (reason) {
            setError(formatError(reason))
          }
        }}
      >
        {form => (
          <>
            <TextInput name="name" label="Name" control={form.control} autoComplete="name" />
            <EmailInput name="email" label="Email" control={form.control} />
            <PasswordInput name="password" label="Password" control={form.control} autoComplete="new-password" />
            {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
            <FormActions>
              <SubmitButton label="Create account" pendingLabel="Creating account…" pending={form.formState.isSubmitting} />
            </FormActions>
          </>
        )}
      </LdForm>
      <p className="mt-4 text-sm">
        Already have an account?
        {' '}
        <Link className="link" to={AUTH_PATHS.login}>Sign in</Link>
      </p>
    </div>
  )
}
