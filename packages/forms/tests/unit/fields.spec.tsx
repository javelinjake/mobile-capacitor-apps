import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { EmailInput, LdForm, SubmitButton, TextareaInput } from '../../src'

const schema = v.object({
  email: v.pipe(v.string(), v.email('Enter an email address')),
  bio: v.pipe(v.string(), v.minLength(1, 'Say something')),
})

type Values = v.InferOutput<typeof schema>

function Harness() {
  return (
    <LdForm<Values> schema={schema} defaultValues={{ email: '', bio: '' }} onSubmit={() => {}}>
      {form => (
        <>
          <EmailInput<Values> name="email" label="Email" control={form.control} />
          <TextareaInput<Values> name="bio" label="Bio" control={form.control} />
          <SubmitButton label="Save" />
        </>
      )}
    </LdForm>
  )
}

describe('form fields', () => {
  it('say nothing is wrong before the form is sent', () => {
    render(<Harness />)
    const email = screen.getByRole('textbox', { name: 'Email' })
    expect(email.getAttribute('aria-invalid')).toBeNull()
    expect(email.getAttribute('aria-describedby')).toBeNull()
  })

  it('mark an invalid field and link it to the text that says why', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    const email = screen.getByRole('textbox', { name: 'Email' })
    await waitFor(() => expect(email.getAttribute('aria-invalid')).toBe('true'))
    const errorId = email.getAttribute('aria-describedby')!
    expect(document.getElementById(errorId)?.textContent).toBe('Enter an email address')

    const bio = screen.getByRole('textbox', { name: 'Bio' })
    expect(bio.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(bio.getAttribute('aria-describedby')!)?.textContent).toBe('Say something')
    // Each field points at its own error, not the other's.
    expect(bio.getAttribute('aria-describedby')).not.toBe(errorId)
  })

  it('clear both once the value is fixed', async () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    const email = screen.getByRole('textbox', { name: 'Email' })
    await waitFor(() => expect(email.getAttribute('aria-invalid')).toBe('true'))

    fireEvent.change(email, { target: { value: 'kev@example.com' } })
    await waitFor(() => expect(email.getAttribute('aria-invalid')).toBeNull())
    expect(email.getAttribute('aria-describedby')).toBeNull()
  })
})
